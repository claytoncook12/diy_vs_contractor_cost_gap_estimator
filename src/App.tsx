import { Authenticated, Unauthenticated, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { SignInForm } from "./SignInForm";
import { SignOutButton } from "./SignOutButton";
import { Toaster } from "sonner";
import { EstimatorApp } from "./EstimatorApp";

export default function App() {
  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <header className="sticky top-0 z-10 bg-white/90 backdrop-blur-sm border-b border-gray-200 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 h-16 flex justify-between items-center">
          <h1 className="text-xl font-bold text-navy">DIY vs Contractor Estimator</h1>
          <Authenticated>
            <SignOutButton />
          </Authenticated>
        </div>
      </header>
      
      <main className="flex-1">
        <Content />
      </main>
      
      <Toaster />
    </div>
  );
}

function Content() {
  const loggedInUser = useQuery(api.auth.loggedInUser);

  if (loggedInUser === undefined) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-navy"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <Authenticated>
        <EstimatorApp />
      </Authenticated>
      
      <Unauthenticated>
        <div className="text-center max-w-2xl mx-auto">
          <div className="mb-8">
            <h2 className="text-4xl font-bold text-navy mb-4">
              Make Smart Home Improvement Decisions
            </h2>
            <p className="text-lg text-gray-600 leading-relaxed">
              Get AI-powered cost comparisons between DIY and contractor approaches 
              for your home projects. Make informed decisions based on your skill level, 
              time, and budget.
            </p>
          </div>
          
          <div className="bg-white rounded-lg shadow-lg p-8 border border-gray-200">
            <h3 className="text-xl font-semibold text-navy mb-4">
              Sign in to get started
            </h3>
            <SignInForm />
          </div>
        </div>
      </Unauthenticated>
    </div>
  );
}
