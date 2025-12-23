/**
 * Application constants
 */

// API Configuration
export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Chart Colors
export const CHART_COLORS = {
  primary: '#3b82f6',
  secondary: '#8b5cf6',
  success: '#10b981',
  warning: '#f59e0b',
  danger: '#ef4444',
  info: '#06b6d4',
  colors: [
    '#3b82f6', // blue
    '#8b5cf6', // purple
    '#10b981', // green
    '#f59e0b', // amber
    '#ef4444', // red
    '#06b6d4', // cyan
    '#ec4899', // pink
    '#f97316', // orange
  ],
};

// Default Risk-Free Rate (annualized)
export const DEFAULT_RISK_FREE_RATE = 0.02; // 2%

// Periods per year
export const PERIODS_PER_YEAR = {
  daily: 252,
  weekly: 52,
  monthly: 12,
  quarterly: 4,
  yearly: 1,
};

// Date formats
export const DATE_FORMATS = {
  short: 'MMM dd, yyyy',
  long: 'MMMM dd, yyyy',
  iso: 'yyyy-MM-dd',
};

// File upload limits
export const FILE_LIMITS = {
  maxSize: 10 * 1024 * 1024, // 10MB
  allowedTypes: ['text/csv', 'application/vnd.ms-excel'],
};

// Portfolio constraints
export const PORTFOLIO_CONSTRAINTS = {
  minWeight: 0,
  maxWeight: 1,
  defaultMinWeight: 0,
  defaultMaxWeight: 1,
};

