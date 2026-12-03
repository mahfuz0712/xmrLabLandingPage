import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <main className="container not-found">
      <span>404 / NOT FOUND</span>
      <h1>Lost in the lab?</h1>
      <Link className="button button-primary" to="/">
        <ArrowLeft size={16} /> Back home
      </Link>
    </main>
  );
}
