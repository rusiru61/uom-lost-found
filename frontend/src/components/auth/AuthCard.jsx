import AuthLayout from "../AuthLayout";

function AuthCard({ children }) {
  return (
    <AuthLayout>
      <div className="w-full max-w-md rounded-[28px] border border-line bg-white p-6 shadow-soft sm:p-8">
        {children}
      </div>
    </AuthLayout>
  );
}

export default AuthCard;