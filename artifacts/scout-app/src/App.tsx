import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Layout from "@/components/Layout";
import Home from "@/pages/Home";
import Leagues from "@/pages/Leagues";
import LeagueNew from "@/pages/LeagueNew";
import LeagueEdit from "@/pages/LeagueEdit";
import LeagueDetail from "@/pages/LeagueDetail";
import Players from "@/pages/Players";
import PlayerNew from "@/pages/PlayerNew";
import PlayerEdit from "@/pages/PlayerEdit";
import PlayerDetail from "@/pages/PlayerDetail";
import Pipeline from "@/pages/Pipeline";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient();

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/leagues" component={Leagues} />
        <Route path="/leagues/new" component={LeagueNew} />
        <Route path="/leagues/:id/edit" component={LeagueEdit} />
        <Route path="/leagues/:id" component={LeagueDetail} />
        <Route path="/players" component={Players} />
        <Route path="/players/new" component={PlayerNew} />
        <Route path="/players/:id/edit" component={PlayerEdit} />
        <Route path="/players/:id" component={PlayerDetail} />
        <Route path="/pipeline" component={Pipeline} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
