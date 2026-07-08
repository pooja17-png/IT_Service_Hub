"""enterprise ai engine

Revision ID: 9f3c1a7b2e40
Revises: 345639a56e4a
Create Date: 2026-07-02 11:00:00.000000+00:00

Adds the Enterprise AI Engine tables: the vector store (``ai_document_chunk``),
conversation memory (``ai_conversation`` / ``ai_message``), and the analytics
query log (``ai_query_log``).

The chunk ``embedding`` column is a pgvector ``vector(N)`` on PostgreSQL and a
portable JSON array elsewhere — matching the model's ``EmbeddingColumn`` variant.
On PostgreSQL the ``vector`` extension is created first; on other backends
(e.g. the SQLite test database) that step is skipped and the column is JSON, so
the same migration runs everywhere.
"""
from __future__ import annotations

from collections.abc import Sequence

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from app.core.config import settings

# revision identifiers, used by Alembic.
revision: str = '9f3c1a7b2e40'
down_revision: str | None = '345639a56e4a'
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

_EMBEDDING_DIM = settings.ai.embedding_dimension


def _embedding_column() -> sa.types.TypeEngine:
    """JSON on generic backends; pgvector ``vector(N)`` on PostgreSQL."""
    try:
        from pgvector.sqlalchemy import Vector

        return sa.JSON().with_variant(Vector(_EMBEDDING_DIM), "postgresql")
    except Exception:  # pragma: no cover - pgvector always present in this project
        return sa.JSON()


def upgrade() -> None:
    bind = op.get_bind()
    if bind.dialect.name == "postgresql":
        # Enable pgvector before creating the vector column.
        op.execute("CREATE EXTENSION IF NOT EXISTS vector")

    op.create_table(
        'ai_document_chunk',
        sa.Column('source_type', sa.String(length=30), nullable=False),
        sa.Column('source_id', sa.Uuid(), nullable=False),
        sa.Column('source_title', sa.String(length=300), nullable=False),
        sa.Column('chunk_index', sa.Integer(), nullable=False),
        sa.Column('content', sa.Text(), nullable=False),
        sa.Column('locator', sa.String(length=100), nullable=True),
        sa.Column('embedding', _embedding_column(), nullable=True),
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('(CURRENT_TIMESTAMP)'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('(CURRENT_TIMESTAMP)'), nullable=False),
        sa.PrimaryKeyConstraint('id', name=op.f('pk_ai_document_chunk')),
    )
    with op.batch_alter_table('ai_document_chunk', schema=None) as batch_op:
        batch_op.create_index(batch_op.f('ix_ai_document_chunk_source_id'), ['source_id'], unique=False)
        batch_op.create_index(batch_op.f('ix_ai_document_chunk_source_type'), ['source_type'], unique=False)

    op.create_table(
        'ai_conversation',
        sa.Column('user_id', sa.Uuid(), nullable=True),
        sa.Column('title', sa.String(length=300), nullable=False),
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('(CURRENT_TIMESTAMP)'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('(CURRENT_TIMESTAMP)'), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['user.id'], name=op.f('fk_ai_conversation_user_id_user'), ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id', name=op.f('pk_ai_conversation')),
    )
    with op.batch_alter_table('ai_conversation', schema=None) as batch_op:
        batch_op.create_index(batch_op.f('ix_ai_conversation_user_id'), ['user_id'], unique=False)

    op.create_table(
        'ai_message',
        sa.Column('conversation_id', sa.Uuid(), nullable=False),
        sa.Column('role', sa.String(length=16), nullable=False),
        sa.Column('content', sa.Text(), nullable=False),
        sa.Column('payload', sa.JSON().with_variant(postgresql.JSONB(astext_type=sa.Text()), 'postgresql'), nullable=True),
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('(CURRENT_TIMESTAMP)'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('(CURRENT_TIMESTAMP)'), nullable=False),
        sa.ForeignKeyConstraint(['conversation_id'], ['ai_conversation.id'], name=op.f('fk_ai_message_conversation_id_ai_conversation'), ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id', name=op.f('pk_ai_message')),
    )
    with op.batch_alter_table('ai_message', schema=None) as batch_op:
        batch_op.create_index(batch_op.f('ix_ai_message_conversation_id'), ['conversation_id'], unique=False)

    op.create_table(
        'ai_query_log',
        sa.Column('user_id', sa.Uuid(), nullable=True),
        sa.Column('conversation_id', sa.Uuid(), nullable=True),
        sa.Column('question', sa.Text(), nullable=False),
        sa.Column('question_norm', sa.String(length=500), nullable=False),
        sa.Column('confidence', sa.Float(), nullable=False),
        sa.Column('answered', sa.Boolean(), nullable=False),
        sa.Column('low_confidence', sa.Boolean(), nullable=False),
        sa.Column('sources_used', sa.Integer(), nullable=False),
        sa.Column('top_score', sa.Float(), nullable=False),
        sa.Column('response_ms', sa.Integer(), nullable=False),
        sa.Column('provider', sa.String(length=30), nullable=False),
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('(CURRENT_TIMESTAMP)'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('(CURRENT_TIMESTAMP)'), nullable=False),
        sa.ForeignKeyConstraint(['conversation_id'], ['ai_conversation.id'], name=op.f('fk_ai_query_log_conversation_id_ai_conversation'), ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['user_id'], ['user.id'], name=op.f('fk_ai_query_log_user_id_user'), ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id', name=op.f('pk_ai_query_log')),
    )
    with op.batch_alter_table('ai_query_log', schema=None) as batch_op:
        batch_op.create_index(batch_op.f('ix_ai_query_log_conversation_id'), ['conversation_id'], unique=False)
        batch_op.create_index(batch_op.f('ix_ai_query_log_question_norm'), ['question_norm'], unique=False)
        batch_op.create_index(batch_op.f('ix_ai_query_log_user_id'), ['user_id'], unique=False)


def downgrade() -> None:
    with op.batch_alter_table('ai_query_log', schema=None) as batch_op:
        batch_op.drop_index(batch_op.f('ix_ai_query_log_user_id'))
        batch_op.drop_index(batch_op.f('ix_ai_query_log_question_norm'))
        batch_op.drop_index(batch_op.f('ix_ai_query_log_conversation_id'))
    op.drop_table('ai_query_log')

    with op.batch_alter_table('ai_message', schema=None) as batch_op:
        batch_op.drop_index(batch_op.f('ix_ai_message_conversation_id'))
    op.drop_table('ai_message')

    with op.batch_alter_table('ai_conversation', schema=None) as batch_op:
        batch_op.drop_index(batch_op.f('ix_ai_conversation_user_id'))
    op.drop_table('ai_conversation')

    with op.batch_alter_table('ai_document_chunk', schema=None) as batch_op:
        batch_op.drop_index(batch_op.f('ix_ai_document_chunk_source_type'))
        batch_op.drop_index(batch_op.f('ix_ai_document_chunk_source_id'))
    op.drop_table('ai_document_chunk')
