import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  auth,
  createUserWithEmailAndPassword,
  signInWithPopup,
  googleProvider,
} from "../../firebase";
import axios from "axios";
import mockLogo from "../../assets/images/mockLogo.png";
import googleIcon from "../../assets/images/google.png";

const Signup = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSignup = async () => {
    try {
      await createUserWithEmailAndPassword(auth, email, password);
      const response = await axios.post(
        "http://localhost:5000/api/auth/signup",
        { email, password }
      );

      alert(response.data.message); // ✅ Show success message
    } catch (error) {
      console.error(
        "Signup Error:",
        error.response?.data?.error || error.message
      );
      alert("Signup Failed: " + (error.response?.data?.error || error.message)); // ✅ Show actual error
    }
  };

  const signupWithGoogle = async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;
      await axios.post("http://localhost:5000/api/auth/signup", {
        email: user.email,
      });
      alert("Google Signup Successful!");
    } catch (error) {
      alert("Google Signup Failed!");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl ">
        <img src={mockLogo} alt="Logo" className="w-20 h-20 mx-auto" />
        <h2 className="text-lg font-plight text-center text-primary mb-5">
         ResumeShaper
        </h2>
        <h2 className="text-xl font-plight text-left mb-5 text-primary">
          Create an Account
        </h2>
        <div className="flex flex-col space-y-4">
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
          <button
            onClick={handleSignup}
            className="w-full bg-primary rounded-lg text-white p-2 mb-3"
          >
            Signup
          </button>

          <div className="relative text-center text-sm after:absolute after:inset-0 after:top-1/2 after:z-0 after:flex after:items-center after:border-t after:border-border mb-3">
            <span className="relative z-10 bg-background px-2 text-muted-foreground">
              Or continue with
            </span>
          </div>

          <button
            onClick={signupWithGoogle}
            type="button"
            className="w-full border border-gray-200 p-2 rounded-lg flex flex-row items-center justify-center gap-2 hover:bg-gray-100"
          >
            <img src={googleIcon} alt="Google Logo" className="w-6 h-6" />
            <p className="text-gray-600 text-sm">Sign in with Google</p>
          </button>
        </div>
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
