// web app firebase config
const firebaseConfig = {
    apiKey: import.meta.env.REACT_APP_APIKEY,
    authDomain: import.meta.env.REACT_APP_AUTHDOMAIN,
    projectId: import.meta.env.REACT_APP_PROJECTID,
    storageBucket: import.meta.env.REACT_APP_STORAGEBUCKET,
    messagingSenderId: import.meta.env.REACT_APP_MESSAGINGSENDERID,
    appId: import.meta.env.REACT_APP_APPID
};

export default firebaseConfig;
