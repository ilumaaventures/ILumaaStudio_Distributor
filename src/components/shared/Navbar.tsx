import { Link } from "react-router-dom";
import iconImg from "../../assets/images/icon.png";

export default function Navbar() {
  return (
    <nav className="h-16 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 flex items-center justify-between">
      <Link to="/" className="flex items-center gap-2">
        <img src={iconImg} alt="ILumaa" className="w-8 h-8 rounded-lg" />
        <span className="font-extrabold text-slate-900 dark:text-white">
          ILUMAA<span className="text-teal-600">Distributor</span>
        </span>
      </Link>
    </nav>
  );
}
