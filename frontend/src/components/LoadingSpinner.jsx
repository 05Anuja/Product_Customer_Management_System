import { Loader2 } from 'lucide-react';

const LoadingSpinner = ({ label = 'Loading...', fullHeight = false }) => {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 ${
        fullHeight ? 'min-h-[320px]' : 'py-12'
      }`}
    >
      <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      <p className="text-sm font-medium text-slate-500">{label}</p>
    </div>
  );
};

export default LoadingSpinner;
