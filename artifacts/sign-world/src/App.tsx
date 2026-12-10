import { type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { AppShell } from '@/components/app-shell';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import Home from '@/pages/home';
import Learn from '@/pages/learn';
import Practice from '@/pages/practice';
import Flashcards from '@/pages/flashcards';
import Quiz from '@/pages/quiz';
import NotFound from '@/pages/not-found';
import Reading from '@/pages/reading';
import Games from '@/pages/games';
import Progress from '@/pages/progress';
import Visual from '@/pages/visual';
import Signs from '@/pages/signs';
import Teacher from '@/pages/teacher';
import Settings from '@/pages/settings';
import Stories from '@/pages/stories';
import Story from '@/pages/story';
import Check from '@/pages/check';
import AdvancedTeacher from '@/pages/advanced-teacher';
import {
  Route,
  Switch,
  useLocation,
  Router as WouterRouter,
} from 'wouter';

const queryClient = new QueryClient();

function Router() {
  return (
    // Keep a shared shell (sidebar, navbar) outside the boundary so it
    // survives a page crash.
    <RoutedErrorBoundary>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/learn" component={Learn} />
        <Route path="/practice" component={Practice} />
        <Route path="/flashcards" component={Flashcards} />
        <Route path="/quiz" component={Quiz} />
        <Route path="/reading" component={Reading} />
        <Route path="/games" component={Games} />
        <Route path="/progress" component={Progress} />
        <Route path="/visual" component={Visual} />
        <Route path="/signs" component={Signs} />
        <Route path="/teacher" component={Teacher} />
        <Route path="/teacher/advanced" component={AdvancedTeacher} />
        <Route path="/settings" component={Settings} />
        <Route path="/stories" component={Stories} />
        <Route path="/stories/:id" component={Story} />
        <Route path="/check" component={Check} />
        <Route component={NotFound} />
      </Switch>
    </RoutedErrorBoundary>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <AppShell>
            <Router />
          </AppShell>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
