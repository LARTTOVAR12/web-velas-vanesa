import { initializeApp } from "firebase/app";
import { initializeAppCheck, CustomProvider } from "firebase/app-check";
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager
} from "firebase/firestore";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const enterpriseScriptPromises = new Map();

const loadRecaptchaEnterpriseScript = (siteKey) => {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("window no disponible"));
  }
  if (window.grecaptcha?.enterprise?.execute) {
    return Promise.resolve(window.grecaptcha.enterprise);
  }
  if (enterpriseScriptPromises.has(siteKey)) {
    return enterpriseScriptPromises.get(siteKey);
  }
  const promise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://www.google.com/recaptcha/enterprise.js?render=${encodeURIComponent(siteKey)}`;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (window.grecaptcha?.enterprise) {
        resolve(window.grecaptcha.enterprise);
      } else {
        enterpriseScriptPromises.delete(siteKey);
        reject(new Error("grecaptcha.enterprise no disponible tras cargar el script"));
      }
    };
    script.onerror = () => {
      enterpriseScriptPromises.delete(siteKey);
      reject(new Error("No se pudo cargar reCAPTCHA Enterprise"));
    };
    document.head.appendChild(script);
  });
  enterpriseScriptPromises.set(siteKey, promise);
  return promise;
};

const createRecaptchaEnterpriseProvider = (firebaseApp, siteKey) =>
  new CustomProvider({
    getToken: async () => {
      const enterprise = await loadRecaptchaEnterpriseScript(siteKey);
      const recaptchaToken = await new Promise((resolve, reject) => {
        enterprise.ready(() => {
          try {
            Promise.resolve(
              enterprise.execute(siteKey, { action: "fire_app_check" })
            ).then(resolve, reject);
          } catch (execErr) {
            reject(execErr);
          }
        });
      });

      const { projectId, appId, apiKey } = firebaseApp.options;
      const response = await fetch(
        `https://firebaseappcheck.googleapis.com/v1/projects/${projectId}/apps/${appId}:exchangeRecaptchaEnterpriseToken?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ recaptcha_enterprise_token: recaptchaToken })
        }
      );

      if (!response.ok) {
        const errBody = await response.text().catch(() => "");
        throw new Error(`App Check exchange HTTP ${response.status}: ${errBody}`);
      }

      const data = await response.json();
      const ttlMatch = String(data.ttl || "3600s").match(/^([\d.]+)s$/);
      const ttlMs = ttlMatch ? Number(ttlMatch[1]) * 1000 : 3600 * 1000;
      return {
        token: data.token,
        expireTimeMillis: Date.now() + ttlMs
      };
    }
  });

const firebaseConfig = {
  projectId: "velas-vanesa-lt",
  appId: "1:1059611042237:web:6f9112f776099ba0caf2d4",
  storageBucket: "velas-vanesa-lt.firebasestorage.app",
  apiKey: "AIzaSyArH-X6GgFk0V7tJr4c1l34xib9HHUmGKw",
  authDomain: "velas-vanesa-lt.firebaseapp.com",
  messagingSenderId: "1059611042237",
  projectNumber: "1059611042237",
  version: "2"
};

export const app = initializeApp(firebaseConfig);

const RECAPTCHA_SITE_KEY = String(import.meta.env.VITE_RECAPTCHA_SITE_KEY || "").trim();
if (RECAPTCHA_SITE_KEY && typeof window !== "undefined") {
  try {
    if (import.meta.env.DEV && import.meta.env.VITE_FIREBASE_APPCHECK_DEBUG_TOKEN) {
      const dbg = String(import.meta.env.VITE_FIREBASE_APPCHECK_DEBUG_TOKEN).trim();
      self.FIREBASE_APPCHECK_DEBUG_TOKEN = dbg === "true" ? true : dbg;
    }
    initializeAppCheck(app, {
      provider: createRecaptchaEnterpriseProvider(app, RECAPTCHA_SITE_KEY),
      isTokenAutoRefreshEnabled: true
    });
  } catch (err) {
    console.warn("No se pudo inicializar Firebase App Check:", err);
  }
}

let firestoreInstance;
try {
  firestoreInstance = initializeFirestore(app, {
    localCache: persistentLocalCache({
      tabManager: persistentMultipleTabManager()
    })
  });
} catch {
  firestoreInstance = getFirestore(app);
}

export const db = firestoreInstance;
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
