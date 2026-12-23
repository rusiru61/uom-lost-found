import { Link } from "react-router-dom";
import { Search } from "lucide-react";

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2.5">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink text-white">
        <Search size={18} strokeWidth={2.5} />
      </span>
      <span className="text-base font-bold tracking-normal max-[359px]:sr-only sm:text-lg">
        UoM Lost &amp; Found
      </span>
    </Link>
  );
}

export default Logo;