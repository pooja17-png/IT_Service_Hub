/** Auth module barrel — session provider, hook, guards, and types. */
export { AuthProvider } from './AuthProvider';
export { useAuth } from './useAuth';
export { ProtectedRoute, RoleRoute } from './ProtectedRoute';
export { AuthContext, type AuthUser, type AuthStatus, type AuthContextValue } from './auth-context';
export { authUserToProfile } from './profile';
