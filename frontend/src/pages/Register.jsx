import {
  useState,
} from "react";

import {
  register,
} from "../api/auth";

function Register() {
  const [form, setForm] =
    useState({
      name: "",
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
      await register(form);

      setMessage(
        "Registration successful"
      );
    } catch (
      error
    ) {
      setMessage(
        error.response?.data
          ?.detail ||
          "Registration failed"
      );
    }
  }

  return (
    <div className="max-w-md mx-auto bg-white p-6 rounded-lg shadow">

      <h1 className="text-3xl font-bold mb-6">
        Register
      </h1>

      <form
        onSubmit={
          handleSubmit
        }
        className="space-y-4"
      >
        <input
          className="w-full border p-3 rounded"
          placeholder="Name"
          value={form.name}
          onChange={(e) =>
            setForm({
              ...form,
              name:
                e.target.value,
            })
          }
        />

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
          Register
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

export default Register;