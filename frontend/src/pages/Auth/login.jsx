import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { auth, signInWithPopup, googleProvider, signInWithEmailAndPassword } from "../../firebase";
import { onAuthStateChanged } from "firebase/auth";
import mockLogo from "../../assets/images/mockLogo.png";
import googleIcon from "../../assets/images/google.png";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // Listen for auth state changes (optional, for redirect if already logged in)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        navigate("/dashboard");
      }
    });
    return () => unsubscribe();
  }, [navigate]);

  const validateEmail = (email) => {
    return email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);
  };

  const handleLogin = async () => {
    setError("");
    setLoading(true);
    
    // Validate email and password
    if (!email || !validateEmail(email)) {
      setError("Please enter a valid email address");
      setLoading(false);
      return;
    }
    
    if (!password) {
      setError("Please enter your password");
      setLoading(false);
      return;
    }
    
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      console.log("Login successful for:", userCredential.user.email);
      navigate("/dashboard");
    } catch (error) {
      console.error("Login Error:", error.code, error.message);
      
      // Handle specific Firebase error codes
      if (error.code === "auth/user-not-found") {
        setError("No account found with this email. Please sign up.");
      } else if (error.code === "auth/wrong-password") {
        setError("Incorrect password. Please try again.");
      } else if (error.code === "auth/invalid-credential") {
        setError("Invalid login credentials. Please check your email and password.");
      } else if (error.code === "auth/too-many-requests") {
        setError("Too many unsuccessful login attempts. Please try again later or reset your password.");
      } else {
        setError("Login failed: " + error.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const loginWithGoogle = async () => {
    setError("");
    setLoading(true);
    
    try {
      await signInWithPopup(auth, googleProvider);
      navigate("/dashboard");
    } catch (error) {
      console.error("Google Login Error:", error.code, error.message);
      
      if (error.code === 'auth/popup-closed-by-user') {
        setError('Sign-in popup was closed before completing the sign-in.');
      } else if (error.code === 'auth/popup-blocked') {
        setError('Sign-in popup was blocked by the browser. Please allow popups for this site.');
      } else if (error.code === 'auth/cancelled-popup-request') {
        setError('Multiple popup requests were triggered. Please try again.');
      } else {
        setError('Google sign-in failed: ' + error.message);
      }
    } finally {
      setLoading(false);
    }
  };

  // Handle Enter key press for login
  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleLogin();
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl">
        <img src={mockLogo} alt="Logo" className="w-20 h-20 mx-auto" />
        <h2 className="text-lg font-plight text-center text-primary mb-5">
          ResumeShaper
        </h2>
        <h2 className="text-xl font-plight text-left mb-5 text-primary">Login</h2>
        
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}
        
        <div className="flex flex-col space-y-4">
          <input
            type="email"
            placeholder="Email"
            className="input input-bordered w-full text-black border mb-3 p-1.5"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyPress={handleKeyPress}
            disabled={loading}
          />
          <input
            type="password"
            placeholder="Password"
            className="input input-bordered w-full text-black border mb-3 p-1.5"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyPress={handleKeyPress}
            disabled={loading}
          />
          <button
            onClick={handleLogin}
            className="w-full bg-primary rounded-lg text-white p-2 mb-3"
            disabled={loading}
          >
            {loading ? "Processing..." : "Login"}
          </button>

          <div className="relative text-center text-sm after:absolute after:inset-0 after:top-1/2 after:z-0 after:flex after:items-center after:border-t after:border-border mb-3">
            <span className="relative z-10 bg-background px-2 text-muted-foreground">
              Or continue with
            </span>
          </div>

          <button
            onClick={loginWithGoogle}
            type="button"
            className="w-full border border-gray-200 p-2 rounded-lg flex flex-row items-center justify-center gap-2 hover:bg-gray-100"
            disabled={loading}
          >
            <img src={googleIcon} alt="Google Logo" className="w-6 h-6" />
            <p className="text-gray-600 text-sm">Sign in with Google</p>
          </button>
        </div>
        <p className="text-center mt-4 text-sm">
          Don't have an account?{" "}
          <Link
            to="/signup"
            className="text-primary underline font-semibold transition"
          >
            Sign up here
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Login;