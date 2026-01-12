import { Link } from 'react-router-dom';
import libraryBg from '../assets/library-bg.png';

function Hero() {
  return (
    <div className="relative h-[600px] flex items-center justify-center">
      {/* Background Image with Overlay */}
      <div 
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: `url(${libraryBg})`,
        }}
      >
        {/* Reduced opacity from 0.6 (60%) to 0.4 (40%) */}
        <div className="absolute inset-0 bg-black/40"></div>
      </div>

      {/* Content */}
      <div className="relative z-10 text-center px-4 sm:px-6 lg:px-8">
        <h1 className="text-4xl tracking-tight font-extrabold text-white sm:text-5xl md:text-6xl">
          <span className="block">Discover, review, and</span>
          <span className="block text-teal-400">explore books</span>
        </h1>
        <p className="mt-3 max-w-md mx-auto text-base text-gray-300 sm:text-lg md:mt-5 md:text-xl md:max-w-3xl">
          Your ultimate destination for book summaries, reviews, and recommendations.
        </p>
        <div className="mt-5 max-w-md mx-auto sm:flex sm:justify-center md:mt-8">
          <div className="rounded-md shadow">
            <Link
              to="/books"
              className="w-full flex items-center justify-center px-8 py-3 border border-transparent text-base font-medium rounded-md text-white bg-teal-600 hover:bg-teal-700 md:py-4 md:text-lg md:px-10 transition-colors duration-200"
            >
              Explore Books
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Hero; 