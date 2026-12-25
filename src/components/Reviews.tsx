import React from 'react';

const GOOGLE_REVIEWS_URL = 'https://maps.google.com/maps?cid=13348914906472782557';
const GOOGLE_WRITE_REVIEW_URL = 'https://search.google.com/local/writereview?placeid=ChIJUaAl2pz8lG0R3Ro6wWHfQLk';

export const Reviews: React.FC = () => (
  <section id="reviews" className="py-16 bg-slate-50 text-slate-900 border-t border-slate-200">
    <div className="max-w-4xl mx-auto px-4 text-center">
      <div className="inline-flex items-center gap-2 bg-amber-100 text-amber-900 border border-amber-300 px-3.5 py-1.5 rounded-full text-xs font-bold mb-4">
        <span aria-hidden="true">★</span>
        Google customer reviews
      </div>
      <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-950">
        Hear Directly from Get Taxi Kovai Customers
      </h2>
      <p className="text-slate-600 text-sm sm:text-base mt-3 max-w-2xl mx-auto leading-relaxed">
        Google currently reports a 4.6 out of 5 rating from 9 reviews. We link to the live Google listing so customers can read the original feedback and see the latest rating.
      </p>
      <p className="text-xs text-slate-500 mt-2">Rating snapshot checked 25 December 2026.</p>
      <div className="mt-6 flex flex-col sm:flex-row justify-center gap-3">
        <a href={GOOGLE_REVIEWS_URL} target="_blank" rel="noopener noreferrer"
          className="inline-flex items-center justify-center rounded-xl bg-slate-950 text-white font-bold px-6 py-3 text-sm hover:bg-slate-800 transition">
          Read Google Reviews
        </a>
        <a href={GOOGLE_WRITE_REVIEW_URL} target="_blank" rel="noopener noreferrer"
          className="inline-flex items-center justify-center rounded-xl bg-amber-400 text-slate-950 font-bold px-6 py-3 text-sm hover:bg-amber-300 transition">
          Write a Google Review
        </a>
      </div>
    </div>
  </section>
);

export default Reviews;
