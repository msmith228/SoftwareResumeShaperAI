import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { 
  auth, 
  signInWithRedirect, 
  getRedirectResult,
  googleProvider, 
  signInWithEmailAndPassword 
} from "../../firebase";
import { onAuthStateChanged } from "firebase/auth";
import googleIcon from "../../assets/images/google.png";
import { Formik, Form, Field, ErrorMessage, useFormik } from "formik";
import * as Yup from "yup";

// Validation schema
const LoginSchema = Yup.object().shape({
  email: Yup.string()
    .email("Invalid email address")
    .required("Email is required"),
  password: Yup.string()
    .required("Password is required")
});

const Login = () => {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // Check for auth state and redirect result when component mounts
  useEffect(() => {
    // Check if user is already logged in
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        navigate("/dashboard");
      }
    });

    // Check for redirect result
    const checkRedirectResult = async () => {
      setLoading(true);
      try {
        const result = await getRedirectResult(auth);
        if (result) {
          // User successfully signed in after redirect
          navigate("/dashboard");
        }
      } catch (error) {
        console.error("Redirect result error:", error);
        if (error.code) {
          setError(`Google sign-in failed: ${error.message}`);
        }
      } finally {
        setLoading(false);
      }
    };
    
    checkRedirectResult();
    
    return () => unsubscribe();
  }, [navigate]);

  const handleSubmit = async (values, { setSubmitting }) => {
    setError("");
    setLoading(true);
    
    try {
      await signInWithEmailAndPassword(auth, values.email, values.password);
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
      setSubmitting(false);
    }
  };

  const loginWithGoogle = async () => {
    setError("");
    setLoading(true);
    
    try {
      // Use redirect instead of popup for Google sign-in
      await signInWithRedirect(auth, googleProvider);
      // The page will reload/redirect to Google
      // After successful authentication, the user will be redirected back
      // and the useEffect above will handle the result
    } catch (error) {
      console.error("Google Login Error:", error.code, error.message);
      setError('Google sign-in failed: ' + error.message);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl">
        {/* <img src={mockLogo} alt="Logo" className="w-20 h-20 mx-auto" /> */}
        <div className="text-center mb-6">
          <h2 className="text-4xl font-bold text-primary font-outfit relative inline-block">
            Resume Shaper AI
            <svg className="absolute w-full" style={{ bottom: "-8px", left: "0" }} viewBox="0 0 200 8" xmlns="http://www.w3.org/2000/svg">
              <path 
                d="M 0 4 C 40 0, 60 8, 100 4 C 140 0, 160 8, 200 4" 
                fill="none" 
                stroke="currentColor" 
                strokeWidth="2"
                className="text-primary"
              />
            </svg>
          </h2>
          <p className="text-center text-gray-500 mt-4 text-sm">Your AI-powered resume assistant</p>
        </div>
        <h2 className="text-xl font-plight text-left mb-5 text-primary">Login</h2>
        
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}
        
        <Formik
          initialValues={{ email: "", password: "" }}
          validationSchema={LoginSchema}
          onSubmit={handleSubmit}
        >
          {({ isSubmitting, handleSubmit }) => (
            <Form className="flex flex-col space-y-4">
              <div>
                <Field
                  type="email"
                  name="email"
                  placeholder="Email"
                  className="input input-bordered w-full text-black border mb-1 p-1.5"
                  disabled={loading || isSubmitting}
                />
                <ErrorMessage name="email" component="div" className="text-red-500 text-sm mb-2" />
              </div>
              
              <div>
                <Field
                  type="password"
                  name="password"
                  placeholder="Password"
                  className="input input-bordered w-full text-black border mb-1 p-1.5"
                  disabled={loading || isSubmitting}
                />
                <ErrorMessage name="password" component="div" className="text-red-500 text-sm mb-2" />
              </div>
              
              <button
                type="submit"
                className="w-full cursor-pointer bg-primary rounded-lg text-white p-2 mb-3"
                disabled={loading || isSubmitting}
              >
                {loading || isSubmitting ? "Processing..." : "Login"}
              </button>

              <div className="relative text-center text-sm after:absolute after:inset-0 after:top-1/2 after:z-0 after:flex after:items-center after:border-t after:border-border mb-3">
                <span className="relative z-10 bg-background px-2 text-muted-foreground">
                  Or continue with
                </span>
              </div>

              <button
                type="button"
                onClick={loginWithGoogle}
                className="w-full border cursor-pointer border-gray-200 p-2 rounded-lg flex flex-row items-center justify-center gap-2 hover:bg-gray-100"
                disabled={loading || isSubmitting}
              >
                <img src={googleIcon} alt="Google Logo" className="w-6 h-6" />
                <p className="text-gray-600 text-sm">Sign in with Google</p>
              </button>
            </Form>
          )}
        </Formik>
        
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