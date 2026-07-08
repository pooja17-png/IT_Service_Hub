"""
Metrics registry — an in-process collector behind a stable interface.

Like the rate limiter, this defines an abstract :class:`MetricsCollector` and
ships a dependency-free, thread-safe :class:`InMemoryMetricsCollector`. It records
the signals an operator needs to watch a service — request counts by
method/path/status, latency distribution, in-flight requests, and arbitrary
named counters (e.g. rate-limit rejections, auth failures) — and exposes them in
two formats:

* **JSON** — convenient for dashboards and ad-hoc inspection.
* **Prometheus text exposition** — the de-facto scrape format, so the same
  ``/metrics`` endpoint plugs straight into a Prometheus/Grafana stack.

A distributed/real backend (prometheus-client, StatsD) can be added later as
another :class:`MetricsCollector` implementation selected via configuration —
**no call-site changes**, matching the extensibility mandate.

Path cardinality: raw URL paths would explode label cardinality (every id is a
distinct path). Callers pass the *route template* (e.g. ``/api/v1/users/{id}``)
which the performance middleware resolves from the matched route, keeping the
label set bounded.
"""

from __future__ import annotations

import threading
from abc import ABC, abstractmethod
from bisect import bisect_left
from collections import defaultdict
from dataclasses import dataclass, field

# Latency histogram buckets in milliseconds (cumulative "le" upper bounds).
# Chosen to span sub-millisecond handlers to multi-second slow paths.
_LATENCY_BUCKETS_MS: tuple[float, ...] = (
    5, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000,
)


@dataclass
class _HistogramState:
    """Cumulative bucket counts + running sum for a labelled histogram series."""

    bucket_counts: list[int] = field(
        default_factory=lambda: [0] * (len(_LATENCY_BUCKETS_MS) + 1)
    )
    total_count: int = 0
    total_sum_ms: float = 0.0

    def observe(self, value_ms: float) -> None:
        idx = bisect_left(_LATENCY_BUCKETS_MS, value_ms)
        self.bucket_counts[idx] += 1
        self.total_count += 1
        self.total_sum_ms += value_ms


@dataclass(frozen=True)
class MetricsSnapshot:
    """An immutable point-in-time view of the registry, for rendering."""

    counters: dict[str, float]
    labelled_counters: dict[str, dict[tuple[tuple[str, str], ...], float]]
    gauges: dict[str, float]
    request_histograms: dict[tuple[str, str], _HistogramState]


class MetricsCollector(ABC):
    """Interface every metrics backend implements."""

    @abstractmethod
    def increment(self, name: str, value: float = 1.0, **labels: str) -> None:
        """Add ``value`` to a (possibly labelled) counter."""

    @abstractmethod
    def set_gauge(self, name: str, value: float) -> None:
        """Set an instantaneous gauge value."""

    @abstractmethod
    def observe_request(
        self, method: str, route: str, status_code: int, duration_ms: float
    ) -> None:
        """Record one completed HTTP request."""

    @abstractmethod
    def snapshot(self) -> MetricsSnapshot:
        """Return a consistent copy of all series for rendering."""


class InMemoryMetricsCollector(MetricsCollector):
    """Process-local, thread-safe collector. One instance per process."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._counters: dict[str, float] = defaultdict(float)
        # name -> {sorted(label items) -> value}
        self._labelled: dict[str, dict[tuple[tuple[str, str], ...], float]] = defaultdict(
            lambda: defaultdict(float)
        )
        self._gauges: dict[str, float] = defaultdict(float)
        # (method, route) -> histogram
        self._histograms: dict[tuple[str, str], _HistogramState] = {}

    def increment(self, name: str, value: float = 1.0, **labels: str) -> None:
        with self._lock:
            if labels:
                key = tuple(sorted(labels.items()))
                self._labelled[name][key] += value
            else:
                self._counters[name] += value

    def set_gauge(self, name: str, value: float) -> None:
        with self._lock:
            self._gauges[name] = value

    def observe_request(
        self, method: str, route: str, status_code: int, duration_ms: float
    ) -> None:
        status_class = f"{status_code // 100}xx"
        with self._lock:
            self._counters["http_requests_total"] += 1
            self._labelled["http_requests_by_status_total"][
                (("status_class", status_class),)
            ] += 1
            self._labelled["http_requests_by_method_total"][
                (("method", method),)
            ] += 1
            if status_code >= 500:
                self._counters["http_server_errors_total"] += 1
            hist = self._histograms.get((method, route))
            if hist is None:
                hist = _HistogramState()
                self._histograms[(method, route)] = hist
            hist.observe(duration_ms)

    def snapshot(self) -> MetricsSnapshot:
        with self._lock:
            return MetricsSnapshot(
                counters=dict(self._counters),
                labelled_counters={
                    name: dict(series) for name, series in self._labelled.items()
                },
                gauges=dict(self._gauges),
                # _HistogramState is mutable, but the snapshot is read immediately
                # under the same call; copy the fields that get rendered.
                request_histograms={
                    key: _HistogramState(
                        bucket_counts=list(h.bucket_counts),
                        total_count=h.total_count,
                        total_sum_ms=h.total_sum_ms,
                    )
                    for key, h in self._histograms.items()
                },
            )


# Process-wide default collector. A factory (selected by config) can replace this
# when a real backend is introduced.
default_metrics_collector: MetricsCollector = InMemoryMetricsCollector()


def get_metrics_collector() -> MetricsCollector:
    """Accessor so call sites depend on the function, not the module global."""
    return default_metrics_collector


# --- Rendering --------------------------------------------------------------

def render_json(snapshot: MetricsSnapshot) -> dict:
    """Render a snapshot as a JSON-friendly dict for dashboards."""
    latency: dict[str, dict] = {}
    for (method, route), hist in snapshot.request_histograms.items():
        avg = hist.total_sum_ms / hist.total_count if hist.total_count else 0.0
        latency[f"{method} {route}"] = {
            "count": hist.total_count,
            "avg_ms": round(avg, 2),
            "sum_ms": round(hist.total_sum_ms, 2),
        }

    labelled: dict[str, dict[str, float]] = {}
    for name, series in snapshot.labelled_counters.items():
        labelled[name] = {
            ",".join(f"{k}={v}" for k, v in key) or "_": val for key, val in series.items()
        }

    return {
        "counters": snapshot.counters,
        "labelled_counters": labelled,
        "gauges": snapshot.gauges,
        "request_latency": latency,
    }


def _prom_labels(items: tuple[tuple[str, str], ...]) -> str:
    if not items:
        return ""
    inner = ",".join(f'{k}="{v}"' for k, v in items)
    return "{" + inner + "}"


def render_prometheus(snapshot: MetricsSnapshot) -> str:
    """Render a snapshot in Prometheus text exposition format."""
    lines: list[str] = []

    for name, value in sorted(snapshot.counters.items()):
        lines.append(f"# TYPE {name} counter")
        lines.append(f"{name} {value:g}")

    for name, series in sorted(snapshot.labelled_counters.items()):
        lines.append(f"# TYPE {name} counter")
        for key, value in series.items():
            lines.append(f"{name}{_prom_labels(key)} {value:g}")

    for name, value in sorted(snapshot.gauges.items()):
        lines.append(f"# TYPE {name} gauge")
        lines.append(f"{name} {value:g}")

    # Request latency histogram in native Prometheus histogram shape.
    lines.append("# TYPE http_request_duration_ms histogram")
    for (method, route), hist in sorted(snapshot.request_histograms.items()):
        base_labels = (("method", method), ("route", route))
        cumulative = 0
        for i, bound in enumerate(_LATENCY_BUCKETS_MS):
            cumulative += hist.bucket_counts[i]
            le_labels = base_labels + (("le", f"{bound:g}"),)
            lines.append(
                f"http_request_duration_ms_bucket{_prom_labels(le_labels)} {cumulative}"
            )
        # +Inf bucket = total count.
        inf_labels = base_labels + (("le", "+Inf"),)
        lines.append(
            f"http_request_duration_ms_bucket{_prom_labels(inf_labels)} {hist.total_count}"
        )
        lines.append(
            f"http_request_duration_ms_sum{_prom_labels(base_labels)} {hist.total_sum_ms:g}"
        )
        lines.append(
            f"http_request_duration_ms_count{_prom_labels(base_labels)} {hist.total_count}"
        )

    return "\n".join(lines) + "\n"
