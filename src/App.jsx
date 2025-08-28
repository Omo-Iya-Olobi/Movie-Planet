import { useEffect, useState } from "react";
import Search from "./components/Search.jsx";
import Spinner from "./components/Spinner.jsx";
import MovieCard from "./components/MovieCard.jsx";
import { useDebounce } from "react-use";
import { getTrendingMovies, updateSearchCount } from "./appwrite.js";

// Api - a set of rule that allows different software entities to communicate with each other

const API_BASE_URL = "https://api.themoviedb.org/3";

const API_KEY = import.meta.env.VITE_TMDB_API_KEY;

// Log the API_KEY to check if it is loaded correctly
// This is useful for debugging purposes to ensure that the API key is available

// API_OPTIONS - an object that contains the method and headers for the API requests
// It includes the authorization header with the API key for authentication
// The API key is used to access the TMDB API and retrieve movie data
// The accept header specifies that the response should be in JSON format
// This is necessary for the API to understand what format the client expects
// The API_OPTIONS object is used in the fetch requests to the TMDB API
// to ensure that the requests are properly authenticated and formatted

const API_OPTIONS = {
  method: "GET",
  headers: {
    accept: "application/json",
    Authorization: `Bearer ${API_KEY}`,
  },
};

const App = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");

  const [movieList, setMovieList] = useState([]);
  const [errorMessage, setErrorMessage] = useState("");

  const [isLoading, setIsLoading] = useState(false);

  const [trendingMovies, setTrendingMovies] = useState([]);

  // useDebounce is a custom hook that delays the execution of a function until after a specified delay
  // in this case, it waits for 500 milliseconds after the user stops typing before updating
  // the debouncedSearchTerm state, which is then used to fetch movies

  useDebounce(
    () => {
      setDebouncedSearchTerm(searchTerm);
    },
    500,
    [searchTerm]
  );

  // fetchMovies is an asynchronous function that fetches movies from the TMDB API
  // based on the provided search query. It sets the loading state, handles errors,

  const fetchMovies = async (query = "") => {
    setIsLoading(true);
    setErrorMessage("");

    try {
      const endpoint = query
        ? `${API_BASE_URL}/search/movie?query=${encodeURIComponent(query)}`
        : `${API_BASE_URL}/discover/movie?sort_by=popularity.desc`;

      // Fetching movies from the TMDB API using the constructed endpoint
      // and the API options defined earlier

      const response = await fetch(endpoint, API_OPTIONS);

      // Check if the response is ok (status in the range 200-299)
      // If not, throw an error to be caught in the catch block

      if (!response.ok) {
        throw new Error("Network response was not ok");
      }

      // Parse the JSON response and check if the results are valid
      // If not, set an error message and clear the movie list
      // Otherwise, set the movie list with the fetched results
      // If the response contains an error message, set it as the error message

      const data = await response.json();
      if (!data.results || data.response === "false") {
        setErrorMessage(
          data.Error || "failed to fetch movies. Please try again later."
        );
        setMovieList([]);
        return;
      }
      setMovieList(data.results || []);

      if (query && data.results.length > 0) {
        await updateSearchCount(query, data.results[0]);
      }
    } catch (error) {
      console.error(`Error fetching movies: ${error}`);
      setErrorMessage("Error fetching movies. please try again later.");
    } finally {
      setIsLoading(false);
    }
  };

  const loadTrendingMovies = async () => {
    try {
      const movies = await getTrendingMovies();
      setTrendingMovies(movies);
    } catch (error) {
      console.error(`Error fetching trending movies: ${error}`);
    }
  };

  // useEffect hook to fetch movies when the component mounts or when the debounced search term changes
  // This ensures that the movie list is updated based on the user's search input
  // The debouncedSearchTerm is used to avoid making too many API calls while the user is typing

  useEffect(() => {
    fetchMovies(debouncedSearchTerm);
  }, [debouncedSearchTerm]);

  useEffect(() => {
    loadTrendingMovies();
  }, []);

  return (
    <main>
      <div className="pattern" />

      <div className="wrapper">
        <header>
          <img src="./hero.png" alt="hero banner" />
          <h1>
            Find <span className="text-gradient">Movies</span>You'll Enjoy
            Without The Hassle
          </h1>

          <Search searchTerm={searchTerm} setSearchTerm={setSearchTerm} />
        </header>
        {trendingMovies.length > 0 && (
          <section className="trending">
            <h2>Trending Movies</h2>

            <ul>
              {trendingMovies.map((movie, index) => (
                <li key={movie.$id}>
                  <p>{index + 1}</p>
                  <img src={movie.poster_url} alt={movie.searchTerm} />
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* The section below displays the list of movies fetched from the TMDB API */}
        {/* If the movies are still loading, it shows a spinner */}
        {/* If there is an error, it displays the error message */}
        {/* Otherwise, it maps through the movieList and renders a MovieCard for each movie */}
        {/* Each MovieCard displays the movie's title, rating, poster, release date, and language */}

        <section className="all-movies">
          <h2>All Movies</h2>

          {isLoading ? (
            <Spinner />
          ) : errorMessage ? (
            <p className="text-red-500">{errorMessage}</p>
          ) : (
            <ul>
              {movieList.map((movie) => (
                <MovieCard key={movie.id} movie={movie} />
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
};

export default App;
