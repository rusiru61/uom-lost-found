import {
  useState,
} from "react";

import {
  useNavigate,
} from "react-router-dom";

import {
  login as loginRequest,
} from "../api/auth";

import {
  useAuth,
} from "../context/AuthContext";

function Login() {
  const navigate =
    useNavigate();

  const { login } =
    useAuth();

  const [form, setForm] =
    useState({
      email: "",
      password: "",
    });

  const [message, setMessage] =
    useState("");

  async function handleSubmit(
    e
  ) {
    e.preventDefault();

    try {
      const data =
        await loginRequest(
          form
        );

      login(
        data.access_token
      );

      navigate("/");
    } catch (
      error
    ) {
      setMessage(
        error.response?.data
          ?.detail ||
          "Login failed"
      );
    }
  }

  return (
    <div className="max-w-md mx-auto bg-white p-6 rounded-lg shadow">

      <h1 className="text-3xl font-bold mb-6">
        Login
      </h1>

      <form
        onSubmit={
          handleSubmit
        }
        className="space-y-4"
      >
        <input
          className="w-full border p-3 rounded"
          placeholder="Email"
          value={form.email}
          onChange={(e) =>
            setForm({
              ...form,
              email:
                e.target.value,
            })
          }
        />

        <input
          type="password"
          className="w-full border p-3 rounded"
          placeholder="Password"
          value={form.password}
          onChange={(e) =>
            setForm({
              ...form,
              password:
                e.target.value,
            })
          }
        />

        <button
          className="w-full bg-blue-600 text-white py-3 rounded"
        >
          Login
        </button>
      </form>

      {message && (
        <p className="mt-4">
          {message}
        </p>
      )}
    </div>
  );
}

export default Login;