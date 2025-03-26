import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  auth,
  createUserWithEmailAndPassword,
  signInWithRedirect,
  getRedirectResult,
  googleProvider,
} from "../../firebase";
import mockLogo from "../../assets/images/mockLogo.png";
import googleIcon from "../../assets/images/google.png";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";
import { onAuthStateChanged } from "firebase/auth";

// Validation schema
const SignupSchema = Yup.object().shape({
  email: Yup.string()
    .email("Invalid email address")
    .required("Email is required"),
  password: Yup.string()
    .min(6, "Password must be at least 6 characters")
    .required("Password is required"),
});

const Signup = () => {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // Check for redirect result when component mounts
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        navigate("/dashboard");
      }
    });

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
      // Create user with Firebase Authentication
      await createUserWithEmailAndPassword(auth, values.email, values.password);

      // Success - redirect to dashboard or home page
      navigate("/dashboard");
    } catch (error) {
      console.error("Signup Error:", error.code, error.message);

      // Handle specific Firebase error codes
      if (error.code === "auth/email-already-in-use") {
        setError("This email is already registered. Please log in instead.");
      } else if (error.code === "auth/invalid-email") {
        setError("Invalid email format. Please check your email.");
      } else if (error.code === "auth/weak-password") {
        setError("Password is too weak. Please use a stronger password.");
      } else {
        setError("Signup failed: " + error.message);
      }
    } finally {
      setLoading(false);
      setSubmitting(false);
    }
  };

  const signupWithGoogle = async () => {
    setError("");
    setLoading(true);

    try {
      // Use redirect instead of popup for Google sign-in
      await signInWithRedirect(auth, googleProvider);
      // The page will reload/redirect to Google
      // After successful authentication, the user will be redirected back
      // and the useEffect above will handle the result
    } catch (error) {
      console.error("Google Signup Error:", error.code, error.message);
      setError("Google sign-in failed: " + error.message);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl">
        <div className="text-center mb-6">
          <h2 className="text-4xl font-bold text-primary font-outfit relative inline-block">
            Resume Shaper AI
            <svg
              className="absolute w-full"
              style={{ bottom: "-8px", left: "0" }}
              viewBox="0 0 200 8"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M 0 4 C 40 0, 60 8, 100 4 C 140 0, 160 8, 200 4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="text-primary"
              />
            </svg>
          </h2>
          <p className="text-center text-gray-500 mt-4 text-sm">
            Your AI-powered resume assistant
          </p>
        </div>
        <h2 className="text-xl font-plight text-left mb-5 text-primary">
          Create an Account
        </h2>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        <Formik
          initialValues={{ email: "", password: "" }}
          validationSchema={SignupSchema}
          onSubmit={handleSubmit}
        >
          {({ isSubmitting }) => (
            <Form className="flex flex-col space-y-4">
              <div>
                <Field
                  type="email"
                  name="email"
                  placeholder="Email"
                  className="input input-bordered w-full text-black border mb-1 p-1.5"
                  disabled={loading || isSubmitting}
                />
                <ErrorMessage
                  name="email"
                  component="div"
                  className="text-red-500 text-sm mb-2"
                />
              </div>

              <div>
                <Field
                  type="password"
                  name="password"
                  placeholder="Password"
                  className="input input-bordered w-full text-black border mb-1 p-1.5"
                  disabled={loading || isSubmitting}
                />
                <ErrorMessage
                  name="password"
                  component="div"
                  className="text-red-500 text-sm mb-2"
                />
              </div>

              <button
                type="submit"
                className="w-full cursor-pointer bg-primary rounded-lg text-white p-2 mb-3"
                disabled={loading || isSubmitting}
              >
                {loading || isSubmitting ? "Processing..." : "Signup"}
              </button>

              <div className="relative text-center text-sm after:absolute after:inset-0 after:top-1/2 after:z-0 after:flex after:items-center after:border-t after:border-border mb-3">
                <span className="relative z-10 bg-background px-2 text-muted-foreground">
                  Or continue with
                </span>
              </div>

              <button
                type="button"
                onClick={signupWithGoogle}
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
          Already have an account?{" "}
          <Link
            to="/login"
            className="text-primary underline font-semibold transition"
          >
            Login here
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Signup;
