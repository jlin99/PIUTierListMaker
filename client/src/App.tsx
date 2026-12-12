import { Switch, Route } from "wouter";
import { Toaster } from "@/components/ui/toaster";
import NotFound from "@/pages/not-found";
import TierListMaker from "@/pages/TierListMaker";
import { StrictMode } from "react";

function Router() {
  return (
    <Switch>
      <Route path="/" component={TierListMaker} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <StrictMode>
      <Router />
      <Toaster />
    </StrictMode>
  );
}

export default App;
