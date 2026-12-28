import { useLocation, Link } from 'react-router-dom';
import { useEffect } from 'react';

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error('404 Error: User attempted to access non-existent route:', location.pathname);
  }, [location.pathname]);

  return (
    <div
      className="min-h-screen flex items-center justify-center bg-[#FAFAFA] px-4 antialiased"
      style={{ fontFamily: '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif' }}
    >
      <div className="text-center bg-white border border-[#EBEBEB] p-10 rounded-2xl max-w-sm w-full">
        <span className="inline-block px-3 py-1 rounded-full bg-[#F3EFFE] text-[#6D28D9] text-xs font-semibold font-mono mb-4">
          404
        </span>
        <h1 className="text-2xl font-bold text-[#0A0A0A] tracking-[-0.4px] mb-2">Page not found</h1>
        <p className="text-sm text-[#52525B] mb-7">
          The page you are looking for does not exist or was moved.
        </p>
        <Link
          to="/"
          className="inline-flex items-center justify-center bg-[#6D28D9] hover:bg-black text-white font-semibold text-xs py-2.5 px-6 rounded-full transition-colors"
        >
          Return to Home
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
