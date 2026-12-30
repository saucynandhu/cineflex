import { AlertCircle, RotateCcw } from 'lucide-react';

interface ErrorMessageProps {
  message?: string;
  onRetry?: () => void;
}

export default function ErrorMessage({ message = "Something went wrong. Please try again.", onRetry }: ErrorMessageProps) {
  return (
    <div role="alert" className="mx-auto flex max-w-md flex-col items-center justify-center gap-4 px-6 py-16 text-center">
      <AlertCircle className="h-10 w-10 text-[#E50914]" aria-hidden />
      <p className="text-base text-white/80">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn btn-primary">
          <RotateCcw size={18} />
          Try again
        </button>
      )}
    </div>
  );
}
