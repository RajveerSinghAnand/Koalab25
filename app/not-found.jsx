const HomePage = () => {
  return (
    <div className="flex flex-col items-center justify-center flex-grow p-10 text-center">
      <p className="text-lg text-gray-600 dark:text-gray-300 mt-4">
        Oops! The page you're looking for doesn't exist.
      </p>
      <a
        href="/"
        className="mt-6 px-4 py-2 bg-primary text-white rounded-md hover:bg-blue-700 transition"
      >
        Go Back Home
      </a>
    </div>
  );
};

export default HomePage;
