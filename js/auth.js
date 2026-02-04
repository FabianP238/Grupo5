// Auth utility functions
const Auth = {
    // Get token from localStorage
    getToken() {
        return localStorage.getItem('sga_token');
    },
    
    // Get current user
    getUser() {
        const user = localStorage.getItem('sga_user');
        return user ? JSON.parse(user) : null;
    },
    
    // Check if logged in
    isLoggedIn() {
        return !!this.getToken();
    },
    
    // Check if user has role
    hasRole(role) {
        const user = this.getUser();
        return user && user.tipo_usuario === role;
    },
    
    // Check if user has any of the roles
    hasAnyRole(roles) {
        const user = this.getUser();
        return user && roles.includes(user.tipo_usuario);
    },
    
    // Login
    async login(username, password) {
        const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            localStorage.setItem('sga_token', data.token);
            localStorage.setItem('sga_user', JSON.stringify(data.user));
            return { success: true, user: data.user };
        } else {
            return { success: false, message: data.message };
        }
    },
    
    // Logout
    logout() {
        localStorage.removeItem('sga_token');
        localStorage.removeItem('sga_user');
        window.location.href = '/';
    },
    
    // Get auth headers
    getHeaders() {
        const token = this.getToken();
        return {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        };
    },
    
    // API request with auth
    async apiRequest(url, options = {}) {
        const defaultOptions = {
            headers: this.getHeaders()
        };
        
        const response = await fetch(url, { ...defaultOptions, ...options });
        
        if (response.status === 401) {
            // Token expired or invalid
            this.logout();
            throw new Error('Sesión expirada');
        }
        
        return response;
    },
    
    // Redirect by role
    redirectByRole() {
        const user = this.getUser();
        if (!user) {
            window.location.href = '/';
            return;
        }
        
        switch (user.tipo_usuario) {
            case 'admin':
                window.location.href = '/admin';
                break;
            case 'secretaria':
                window.location.href = '/secretaria';
                break;
            case 'docente':
                window.location.href = '/docente';
                break;
            case 'estudiante':
                window.location.href = '/estudiante';
                break;
            default:
                window.location.href = '/';
        }
    }
};

// Export for use in other scripts
if (typeof window !== 'undefined') {
    window.Auth = Auth;
}
