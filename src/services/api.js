import axios from 'axios';

const rawBaseURL =
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  'http://localhost:5000';

// Normalize trailing slashes and strip a trailing /api so endpoint paths stay consistent
const normalizedOrigin = String(rawBaseURL)
  .trim()
  .replace(/\/+$/, '')
  .replace(/\/api$/i, '');

const API = axios.create({
  baseURL: `${normalizedOrigin}/api`,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach Bearer token if stored in localStorage, and let FormData set its own multipart boundary
API.interceptors.request.use(
  (config) => {
    const token =
      localStorage.getItem('token') || localStorage.getItem('accessToken');

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Handle expired/unauthorized sessions cleanly
API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const requestUrl = error.config?.url || '';
      const isAuthEndpoint =
        requestUrl.includes('/auth/login') ||
        requestUrl.includes('/auth/register') ||
        requestUrl.includes('/login') ||
        requestUrl.includes('/register');

      if (!isAuthEndpoint) {
        localStorage.removeItem('token');
        localStorage.removeItem('accessToken');
        localStorage.removeItem('user');
        localStorage.removeItem('employeeId');
        localStorage.removeItem('employeeRole');
      }
    }
    return Promise.reject(error);
  }
);

function normalizeSku(sku) {
  const clean = String(sku || '').trim();
  if (!clean) {
    throw new Error('A valid SKU is required.');
  }
  return encodeURIComponent(clean);
}

function normalizeId(id) {
  const clean = String(id || '').trim();
  if (!clean) {
    throw new Error('A valid user ID is required.');
  }
  return encodeURIComponent(clean);
}

function getApiErrorMessage(error, fallbackMessage) {
  return error?.response?.data?.message || error?.message || fallbackMessage;
}

function buildProductFormData(payload = {}, files = []) {
  const formData = new FormData();

  Object.entries(payload).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    if (Array.isArray(value)) {
      formData.append(key, JSON.stringify(value));
    } else if (String(value).trim() !== '') {
      formData.append(key, value);
    }
  });

  Array.from(files || []).forEach((file) => {
    if (file) {
      formData.append('images', file);
    }
  });

  return formData;
}

// Auth & User API helpers
export const loginUser = async (payload) => {
  try {
    const { data } = await API.post('/auth/login', payload);
    return data;
  } catch (error) {
    throw new Error(getApiErrorMessage(error, 'Login failed'));
  }
};

export const registerUser = async (payload) => {
  try {
    const { data } = await API.post('/auth/register', payload);
    return data;
  } catch (error) {
    throw new Error(getApiErrorMessage(error, 'Registration failed'));
  }
};

export const getAllUsers = async () => {
  try {
    const { data } = await API.get('/auth/users');
    return data;
  } catch (error) {
    throw new Error(getApiErrorMessage(error, 'Failed to fetch users'));
  }
};

export const updateUserProfile = async (payload) => {
  try {
    const { data } = await API.put('/auth/profile', payload);
    return data;
  } catch (error) {
    throw new Error(getApiErrorMessage(error, 'Failed to update profile'));
  }
};

export const updateUserById = async (id, payload) => {
  const encodedId = normalizeId(id);
  try {
    const { data } = await API.put(`/auth/users/${encodedId}`, payload);
    return data;
  } catch (error) {
    throw new Error(getApiErrorMessage(error, 'Failed to update user'));
  }
};

export const updateUserPassword = async (payload) => {
  try {
    const { data } = await API.put('/auth/update-password', payload);
    return data;
  } catch (error) {
    throw new Error(getApiErrorMessage(error, 'Failed to update password'));
  }
};

export const toggleEmployeeStatus = async (id, payload = {}) => {
  const encodedId = normalizeId(id);
  try {
    const { data } = await API.patch(
      `/auth/employees/${encodedId}/status`,
      payload
    );
    return data;
  } catch (error) {
    throw new Error(getApiErrorMessage(error, 'Failed to update user status'));
  }
};

// Product API helpers
export const getAllProducts = async () => {
  try {
    const { data } = await API.get('/products');
    return data;
  } catch (error) {
    throw new Error(getApiErrorMessage(error, 'Failed to fetch products'));
  }
};

export const getProductBySku = async (sku) => {
  const encodedSku = normalizeSku(sku);
  try {
    const { data } = await API.get(`/products/${encodedSku}`);
    return data;
  } catch (error) {
    throw new Error(getApiErrorMessage(error, 'Failed to fetch product'));
  }
};

export const updateProductBySku = async (sku, payload = {}, files = []) => {
  const encodedSku = normalizeSku(sku);
  try {
    const formData = buildProductFormData(payload, files);
    const { data } = await API.put(`/products/${encodedSku}`, formData);
    return data;
  } catch (error) {
    throw new Error(getApiErrorMessage(error, 'Failed to update product'));
  }
};

export const uploadProductImagesBySku = async (sku, payload = {}, files = []) => {
  const encodedSku = normalizeSku(sku);
  try {
    const formData = buildProductFormData(payload, files);
    const { data } = await API.post(
      `/products/${encodedSku}/images`,
      formData
    );
    return data;
  } catch (error) {
    throw new Error(getApiErrorMessage(error, 'Failed to upload product images'));
  }
};

export default API;