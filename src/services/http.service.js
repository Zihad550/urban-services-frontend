import axios from 'axios';
import { getApps } from 'firebase/app';
import { getAuth, getIdToken } from 'firebase/auth';

const getFreshIdToken = async (firebaseUser) => {
    if (firebaseUser) {
        return getIdToken(firebaseUser);
    }
    if (!getApps().length) return null;
    const { currentUser } = getAuth();
    if (!currentUser) return null;
    return getIdToken(currentUser);
};

const axiosConfig = {
    baseURL: import.meta.env.REACT_APP_API_BASE_URL,
    timeout: 15000
};

const axiosInstance = axios.create(axiosConfig);

axiosInstance.interceptors.request.use(async (config) => {
    const token = await getFreshIdToken();
    if (token) {
        config.headers = config.headers || {};
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

axiosInstance.interceptors.response.use(
    (res) => res,
    (err) => {
        console.log('err ->', err);
    }
);

/* class Request {
    async get(url) {
        return instance.get(url).then((res) => res.data);
    }

    async post(url, body) {
        return instance.post(url, body);
    }

    async update(url, body) {
        return instance.patch(url, body);
    }

    async delete(url) {
        return instance.delete(url);
    }
} */

// const httpReq = new Request();

export { getFreshIdToken };
export default axiosInstance;
