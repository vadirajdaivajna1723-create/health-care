import React from 'react';
import { Link } from 'react-router-dom';
import { Home, FileQuestion } from 'lucide-react';
import EmptyState from '../components/EmptyState';

export default function NotFoundPage() {
  return (
    <EmptyState
      icon={FileQuestion}
      title="Page Not Found"
      description="The page you requested does not exist inside MediCare AI."
      action={
        <Link to="/" className="med-btn-primary text-xs">
          <Home className="h-4 w-4" />
          Back to Dashboard
        </Link>
      }
    />
  );
}
