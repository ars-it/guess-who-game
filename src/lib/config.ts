// API configuration for development and production
export const API_CONFIG = {
  // Base API URL
  BASE_URL: process.env.NODE_ENV === 'production' 
    ? process.env.NEXT_PUBLIC_API_URL || 'https://your-api-domain.com'
    : 'http://localhost:3001',
    
  // WebSocket/SSE URL
  WS_URL: process.env.NODE_ENV === 'production'
    ? (process.env.NEXT_PUBLIC_API_URL || 'https://your-api-domain.com').replace('https://', 'wss://').replace('http://', 'ws://')
    : 'http://localhost:3001',
    
  // API endpoints
  ENDPOINTS: {
    SET_TARGET: '/api/set-target',
    GET_TARGET: '/api/get-target',
    STORE_PLAYER: '/api/store-player',
    GET_PLAYERS: '/api/get-players',
    CHAT: '/api/chat',
    SUBMIT_GUESS: '/api/submit-guess',
    RESET_GAME: '/api/reset-game',
    ADMIN_EVENTS: '/api/admin/events',
    HEALTH: '/health',
    ANALYTICS: '/api/analytics'
  }
};

// Helper function to build full API URLs
export const buildApiUrl = (endpoint: string): string => {
  return `${API_CONFIG.BASE_URL}${endpoint}`;
};

// Helper function for SSE connections
export const buildSSEUrl = (endpoint: string): string => {
  return `${API_CONFIG.WS_URL}${endpoint}`;
};

// Environment check utilities
export const isDevelopment = process.env.NODE_ENV === 'development';
export const isProduction = process.env.NODE_ENV === 'production';

// Production-ready fetch wrapper with error handling
export const apiRequest = async (endpoint: string, options: RequestInit = {}) => {
  const url = buildApiUrl(endpoint);
  
  const defaultOptions: RequestInit = {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  };

  try {
    const response = await fetch(url, defaultOptions);
    
    if (!response.ok) {
      throw new Error(`API request failed: ${response.status} ${response.statusText}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error(`API request error for ${endpoint}:`, error);
    throw error;
  }
};
