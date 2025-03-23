import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { auth, signInWithPopup, googleProvider, signInWithEmailAndPassword } from "../../firebase";
import { onAuthStateChanged } from "firebase/auth";
import mockLogo from "../../assets/images/mockLogo.png";
import googleIcon from "../../assets/images/google.png"

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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

  const handleLogin = async () => {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      alert(`Login Successful! Welcome, ${userCredential.user.email}`);
      navigate("/dashboard");
    } catch (error) {
      console.error("Login Error:", error.code, error.message);
      if (error.code === "auth/user-not-found") {
        alert("No account found with this email. Please sign up.");
      } else if (error.code === "auth/wrong-password") {
        alert("Incorrect password. Please try again.");
      } else {
        alert("Login Failed: " + error.message);
      }
    }
  };

  const loginWithGoogle = async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;
      alert(`Google Login Successful! Welcome, ${user.email}`);
      navigate("/dashboard");
    } catch (error) {
      console.error("Google Login Error:", error);
      alert("Google Login Failed!");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="card w-full max-w-md p-8 rounded-2xl">
        <img src={mockLogo} alt="Logo" className="w-20 h-20 mx-auto" />
        <h2 className="text-lg font-plight text-center text-primary mb-5">
         ResumeShaper
        </h2>
        <h2 className="text-xl font-plight text-left mb-5 text-primary">Login</h2>
        <div className="card-body">
          <input
            type="email"
            placeholder="Email"
            className="input input-bordered w-full text-black border mb-3 p-1.5"
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            type="password"
            placeholder="Password"
            className="input input-bordered w-full text-black border mb-3 p-1.5"
            onChange={(e) => setPassword(e.target.value)}
          />
          <button onClick={handleLogin} className="w-full bg-primary rounded-lg text-white p-2 mb-3">
            Login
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
              >
                <img
                  src={googleIcon}
                  alt="Google Logo"
                  className="w-6 h-6"
                />
                <p className="text-gray-600 text-sm">Sign in with Google</p>
              </button>
          <p className="text-center mt-4 text-sm">
            Don't have an account?{" "}
            <Link to="/signup" className="text-primary underline font-semibold transition">
              Sign up here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
