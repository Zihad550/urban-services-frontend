import {
    createUserWithEmailAndPassword,
    getAuth,
    GoogleAuthProvider,
    onAuthStateChanged,
    signInWithEmailAndPassword,
    signInWithPopup,
    signOut,
    updateProfile
} from 'firebase/auth';
import { useEffect, useState } from 'react';
import initializeAuthentication from '../Firebase/firebase.init';
import axiosInstance, { getFreshIdToken } from '../services/http.service';
// https://radiant-sea-18512.${process.env.REACT_APP_API_BASE_URL}app.com/

// providers
const googleProvider = new GoogleAuthProvider();

// initialize firebase app
initializeAuthentication();

const useFirebase = () => {
    const auth = getAuth();

    // user states
    const [user, setUser] = useState({});
    const [savedUser, setSavedUser] = useState({});
    const [savedUserRefresh, setSavedUserRefresh] = useState(0);

    // admin states
    const [admin, setAdmin] = useState(false);
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [adminLoading, setAdminLoading] = useState(true);

    // works states
    const [works, setWorks] = useState();
    const [workRequests, setWorkRequests] = useState([]);
    const [currentWorks, setCurrentWorks] = useState([]);
    const [workUpdate, setWorkUpdate] = useState(false);
    const [completedWorks, setCompletedWorks] = useState('');

    // customers state
    const [customers, setCustomers] = useState([]);

    // workers state
    const [workers, setWorkers] = useState([]);
    const [availableWorkers, setAvailableWorkers] = useState([]);
    const [busyWorkers, setBusyWorkers] = useState([]);
    const [workingStatus, setWorkingStatus] = useState(false);

    // booking states
    const [bookings, setBookings] = useState([]);
    const [requestPending, setRequestPending] = useState([]);
    const [refreshClientRequest, setRefreshClientRequest] = useState(false);

    // job application state
    const [applications, setApplications] = useState([]);
    const [applicationUpdate, setApplicationUpdate] = useState(false);
    const [userApplied, setUserApplied] = useState(false);

    // toLet state
    const [toLets, setToLets] = useState([]);
    const [toLetUpdated, setToLetUpdated] = useState(false);

    // message states
    const [isMessageSent, setIsMessageSent] = useState(false);

    // save user to the server
    const saveUser = async (email, displayName, method, firebaseUser) => {
        const userData = { email, displayName };
        const token = await getFreshIdToken(firebaseUser);
        const headers = {
            'content-type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {})
        };
        const response = await fetch(`${import.meta.env.REACT_APP_API_BASE_URL}/users`, {
            method,
            headers,
            body: JSON.stringify(userData)
        });
        if (response.ok) {
            setSavedUserRefresh((count) => count + 1);
        }
        return response;
    };

    // login using google
    const googleLogin = (location, navigate) => {
        setIsLoading(true);
        signInWithPopup(auth, googleProvider)
            .then((res) => {
                const { user: firebaseUser } = res;
                const destination = location?.state?.from?.pathname || '/';
                saveUser(firebaseUser.email, firebaseUser.displayName, 'PUT', firebaseUser);
                navigate(destination);
                setError('');
            })
            .catch((error) => {
                setError(error.message);
            })
            .finally(() => {
                setIsLoading(false);
            });
    };

    // register
    const registerUser = (email, password, name, navigate, location) => {
        setIsLoading(true);
        createUserWithEmailAndPassword(auth, email, password)
            .then((res) => {
                // set error
                setError('');
                const destination = location?.state?.from?.pathname || '/';
                navigate(destination);
                setUser({ email, displayName: name });
                saveUser(email, name, 'POST', res.user);

                // save name
                updateProfile(auth.currentUser, {
                    displayName: name
                }).catch((error) => {
                    setError(error.message);
                });
            })
            .catch((error) => {
                setError(error.message);
            })
            .finally(() => {
                setIsLoading(false);
            });
    };

    // login
    const login = (email, password, location, navigate) => {
        setIsLoading(true);
        signInWithEmailAndPassword(auth, email, password)
            .then(() => {
                const destination = location?.state?.from?.pathname || '/';
                navigate(destination);
                setError('');
            })
            .catch((error) => setError(error.message))
            .finally(() => {
                setIsLoading(false);
            });
    };

    // logout
    const logOut = () => {
        signOut(auth)
            .then(() => {
                // sign-out successfully
            })
            .catch((error) => setError(error.massage))
            .finally(() => setIsLoading(false));
    };

    // get saved user
    useEffect(() => {
        if (isLoading) return;
        if (!user?.email) {
            setSavedUser({});
            setAdminLoading(false);
            return;
        }
        setAdminLoading(true);
        axiosInstance.get(`/users/${user.email}`).then((res) => {
            if (res?.data) {
                setSavedUser(res.data);
                setAdminLoading(false);
            } else {
                setSavedUser({});
                setAdminLoading(false);
            }
        });
    }, [user.email, isLoading, savedUserRefresh]);

    // get the current worker works
    useEffect(() => {
        if (!user?.email || savedUser?.role !== 'worker') {
            setWorks(undefined);
            setWorkRequests([]);
            setCurrentWorks([]);
            setCompletedWorks('');
            return;
        }
        setWorkUpdate(false);
        getFreshIdToken()
            .then((token) =>
                fetch(`${import.meta.env.REACT_APP_API_BASE_URL}/work?email=${user.email}`, {
                    headers: {
                        'content-type': 'application/json',
                        ...(token ? { Authorization: `Bearer ${token}` } : {})
                    }
                })
            )
            .then((res) => (res.ok ? res.json() : []))
            .then((data) => {
                if (Array.isArray(data) && data.length) {
                    const requests = data.filter((work) => work.workingStatus === 'Pending');
                    setWorkRequests(requests);
                    const currentWorks = data.filter(
                        (work) =>
                            work.workingStatus === 'Not Working' || work.workingStatus === 'Working'
                    );
                    const completedWorks = data.filter(
                        (work) => work.workingStatus === 'Completed'
                    );
                    setCompletedWorks(completedWorks?.length);
                    setCurrentWorks(currentWorks);
                    setWorks(data);
                }
            })
            .catch((err) => console.log(err));
    }, [user.email, savedUser?.role, workUpdate]);

    // get bookings
    useEffect(() => {
        if (!user?.email || savedUser?.role !== 'user') {
            setBookings([]);
            setRequestPending([]);
            return;
        }
        setRefreshClientRequest(false);
        axiosInstance.get(`/hired?email=${user.email}`).then((res) => {
            if (!res?.data) return;
            const { data } = res;
            const bookings = data.filter(
                (item) =>
                    item.workingStatus === 'Not Working' ||
                    item.workingStatus === 'Working' ||
                    item.workingStatus === 'Completed'
            );
            setBookings(bookings);
            const pending = data.filter(
                (item) => item.workingStatus === 'Pending' || item.workingStatus === 'Rejected'
            );
            setRequestPending(pending);
        });
    }, [user.email, savedUser?.role, refreshClientRequest]);

    // get customers
    useEffect(() => {
        if (savedUser?.role !== 'admin') {
            setCustomers([]);
            return;
        }
        axiosInstance.get('/users').then((res) => {
            if (res?.data) {
                setCustomers(res.data);
            }
        });
    }, [savedUser?.role]);

    // get workers
    useEffect(() => {
        if (savedUser?.role !== 'admin') {
            setAvailableWorkers([]);
            setBusyWorkers([]);
            setWorkers([]);
            return;
        }
        setWorkingStatus(false);
        axiosInstance.get('/allWorkers').then((res) => {
            if (!res?.data) return;
            const { data } = res;
            const availableWorkers = data.filter((worker) => worker.workingStatus === 'Free');
            setAvailableWorkers(availableWorkers);
            const busyWorkers = data.filter((worker) => worker.workingStatus === 'Busy');
            setBusyWorkers(busyWorkers);
            setWorkers(data);
        });
    }, [savedUser?.role, workingStatus]);

    // get job applications
    useEffect(() => {
        if (savedUser?.role !== 'admin') {
            setApplications([]);
            return;
        }
        setUserApplied(true);
        axiosInstance.get('/applications').then((res) => {
            if (res?.data) {
                setApplications(res.data);
            }
        });
    }, [savedUser?.role, applicationUpdate, userApplied]);

    // get toLets
    useEffect(() => {
        if (savedUser?.role !== 'admin') {
            setToLets([]);
            return;
        }
        axiosInstance.get('/allToLets').then((res) => {
            if (res?.data) {
                setToLets(res.data);
            }
        });
    }, [savedUser?.role, toLetUpdated]);

    // observe the user
    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
            if (firebaseUser) {
                setAdminLoading(true);
                setUser(firebaseUser);
                setError('');
            } else {
                setUser({});
                setSavedUser({});
                setAdminLoading(false);
            }
            setIsLoading(false);
        });
        return () => unsubscribe();
    }, []);
    return {
        user,
        admin,
        error,
        googleLogin,
        registerUser,
        login,
        logOut,
        isLoading,
        setError,
        adminLoading,
        savedUser,
        works,
        workRequests,
        currentWorks,
        completedWorks,
        setWorkUpdate,
        bookings,
        requestPending,
        customers,
        workers,
        applications,
        setApplicationUpdate,
        setToLetUpdated,
        toLetUpdated,
        toLets,
        availableWorkers,
        busyWorkers,
        applicationUpdate,
        workUpdate,
        refreshClientRequest,
        setRefreshClientRequest,
        setWorkingStatus,
        setIsMessageSent,
        isMessageSent
    };
};

export default useFirebase;
