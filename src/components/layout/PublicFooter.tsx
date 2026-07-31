import { Link } from 'react-router-dom';
import { Bus, Github, Twitter, Linkedin } from 'lucide-react';

export function PublicFooter() {
  return (
    <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white">
                <Bus className="h-5 w-5" />
              </div>
              <span className="text-lg font-bold text-slate-900 dark:text-white">
                Sympo<span className="text-sky-600 dark:text-sky-400">Bus</span>
              </span>
            </div>
            <p className="mt-4 max-w-md text-sm text-slate-500 dark:text-slate-400">
              A centralized platform for students to discover college symposiums and find the
              right college or government bus routes — all in one place.
            </p>
            <div className="mt-5 flex gap-3">
              {[Twitter, Github, Linkedin].map((Icon, i) => (
                <a
                  key={i}
                  href="#"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                  aria-label="Social link"
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-slate-900 dark:text-white">Explore</h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link to="/symposiums" className="text-slate-500 hover:text-sky-600 dark:text-slate-400 dark:hover:text-sky-400">Symposiums</Link></li>
              <li><Link to="/search-bus" className="text-slate-500 hover:text-sky-600 dark:text-slate-400 dark:hover:text-sky-400">Search Bus</Link></li>
              <li><Link to="/colleges" className="text-slate-500 hover:text-sky-600 dark:text-slate-400 dark:hover:text-sky-400">Colleges</Link></li>
              <li><Link to="/login" className="text-slate-500 hover:text-sky-600 dark:text-slate-400 dark:hover:text-sky-400">Admin Login</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-slate-900 dark:text-white">Future Scope</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-500 dark:text-slate-400">
              <li>Live Bus Tracking</li>
              <li>AI Chatbot</li>
              <li>Google Maps Integration</li>
              <li>Notification System</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-200 pt-6 dark:border-slate-800">
          <p className="text-center text-xs text-slate-400">
            Built as a final-year college project. © {new Date().getFullYear()} SympoBus.
          </p>
        </div>
      </div>
    </footer>
  );
}
