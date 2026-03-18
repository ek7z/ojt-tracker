import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { Loader2, Eye, EyeOff, LogIn, AlertCircle } from "lucide-react";
import { authApi } from "../../api/authApi";
import useAuth from "../../hooks/useAuth";
import { ROLE_REDIRECTS } from "../../constants";

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm();

  const onSubmit = async (data) => {
    setServerError('')
    try {
      const res     = await authApi.login(data)
      const payload = res.data?.data ?? res.data
      login(payload)
      navigate(ROLE_REDIRECTS[payload?.user?.role] ?? '/login', { replace: true })
    } catch (err) {
      setServerError(err.response?.data?.error ?? 'Something went wrong.')
    }
  }

  return (
    <div
      className="min-h-screen w-full bg-cover bg-center bg-no-repeat flex items-center justify-end"
      style={{ backgroundImage: "url('/images/login.jpg')" }}
    >
      {/* Gradient overlay — right side slightly darker so card reads cleanly */}
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-slate-900/40" />

      {/* ── Login Card ─────────────────────────────────────────────────────── */}
      <div className="relative z-10 w-full max-w-sm mr-[8%] flex flex-col rounded-2xl overflow-hidden shadow-2xl shadow-slate-900/25 border border-slate-200">
        {/* Card header band */}
        <div className="bg-white px-8 pt-8 pb-6 border-b border-slate-100">
          {/* Company logo */}
          <img
            src="/images/companylogo.png"
            alt="Company logo"
            className="h-9 w-auto object-contain mb-6 "
          />

          <h1 className="text-xl font-semibold text-slate-800 tracking-tight">
            Sign in to your account
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Enter your credentials to access the dashboard.
          </p>
        </div>

        {/* Card body */}
        <div className="bg-white px-8 py-7">
          {/* Server error */}
          {serverError && (
            <div className="mb-5 flex items-start gap-2.5 px-3.5 py-3 rounded-xl bg-red-50/90 border border-red-200/80">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <p className="text-sm text-red-600 leading-snug">{serverError}</p>
            </div>
          )}

          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="space-y-4"
          >
            {/* Email */}
            <div>
              <label
                htmlFor="email"
                className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5"
              >
                Email Address
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="name@company.com"
                className={`w-full border rounded-lg px-3.5 py-2.5 text-sm text-slate-800 bg-white/80 placeholder-slate-300
                  focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/60 focus:border-indigo-400 transition-all duration-150
                  ${errors.email ? "border-red-300 focus:ring-red-400/60 focus:border-red-400" : "border-slate-200"}`}
                {...register("email", {
                  required: "Email is required.",
                  pattern: {
                    value: /^\S+@\S+\.\S+$/,
                    message: "Enter a valid email address.",
                  },
                })}
              />
              {errors.email && (
                <p className="text-xs text-red-500 mt-1.5 flex items-center gap-1">
                  <span className="w-3 h-3 inline-block">&#x26A0;</span>
                  {errors.email.message}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="password"
                className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  className={`w-full border rounded-lg px-3.5 py-2.5 pr-10 text-sm text-slate-800 bg-white/80 placeholder-slate-300
                    focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/60 focus:border-indigo-400 transition-all duration-150
                    ${errors.password ? "border-red-300 focus:ring-red-400/60 focus:border-red-400" : "border-slate-200"}`}
                  {...register("password", {
                    required: "Password is required.",
                    minLength: {
                      value: 6,
                      message: "Password must be at least 6 characters.",
                    },
                  })}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300 hover:text-slate-500 transition-colors"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-red-500 mt-1.5 flex items-center gap-1">
                  <span className="w-3 h-3 inline-block">&#x26A0;</span>
                  {errors.password.message}
                </p>
              )}
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full mt-1 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800
                disabled:opacity-55 disabled:cursor-not-allowed
                text-white font-semibold py-2.5 px-4 rounded-lg text-sm
                transition-all duration-150 flex items-center justify-center gap-2
                shadow-md shadow-indigo-600/25 hover:shadow-lg hover:shadow-indigo-600/30"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  Sign In
                </>
              )}
            </button>
          </form>
        </div>

        {/* Card footer */}
        <div className="bg-slate-50 px-8 py-4 border-t border-slate-100">
          <p className="text-xs text-slate-400 text-center">
            Having trouble accessing your account?{" "}
            <span className="text-indigo-500 hover:text-indigo-700 cursor-pointer transition-colors font-medium">
              Contact your administrator
            </span>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
