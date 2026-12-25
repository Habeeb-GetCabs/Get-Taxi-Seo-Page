import React from 'react';

import { CALL_PHONE_E164 } from '../data/contact';

/**
 * TaxiSchema Component
 * Injects Google-compliant JSON-LD structured data for TaxiService & LocalBusiness rich snippets.
 */
export const TaxiSchema = ({
  businessName = 'Get Taxi Kovai',
  url = 'https://gettaxikovai.in',
  telephone = CALL_PHONE_E164,
  priceRange = '₹80 - ₹3,500',
  currenciesAccepted = 'INR',
  additionalSchema = null,
}) => {
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': ['TaxiService', 'LocalBusiness'],
        '@id': `${url}/#taxiservice`,
        name: businessName,
        alternateName: 'Get Taxi Kovai - Coimbatore Call Taxi',
        description:
          'Premier 24/7 call taxi, outstation drop taxi, airport transfers, and hourly car rentals in Coimbatore and across Tamil Nadu with 100% transparent pricing.',
        url: url,
        telephone: telephone,
        priceRange: priceRange,
        currenciesAccepted: currenciesAccepted,
        paymentAccepted: 'Cash, UPI, Credit Card, Debit Card, Net Banking',
        image: `${url}/images/brand/og-banner.webp`,
        logo: `${url}/images/brand/logo.webp`,
        address: {
          '@type': 'PostalAddress',
          streetAddress: 'Gandhipuram Central',
          addressLocality: 'Coimbatore',
          addressRegion: 'Tamil Nadu',
          postalCode: '641012',
          addressCountry: 'IN',
        },
        geo: {
          '@type': 'GeoCoordinates',
          latitude: 11.0168,
          longitude: 76.9558,
        },
        openingHoursSpecification: [
          {
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: [
              'Monday',
              'Tuesday',
              'Wednesday',
              'Thursday',
              'Friday',
              'Saturday',
              'Sunday',
            ],
            opens: '00:00',
            closes: '23:59',
          },
        ],
        areaServed: [
          { '@type': 'City', name: 'Coimbatore' },
          { '@type': 'City', name: 'Tirupur' },
          { '@type': 'City', name: 'Erode' },
          { '@type': 'City', name: 'Salem' },
          { '@type': 'City', name: 'Ooty' },
          { '@type': 'City', name: 'Kodaikanal' },
          { '@type': 'City', name: 'Madurai' },
          { '@type': 'City', name: 'Trichy' },
        ],
        knowsAbout: [
          'Outstation Cabs',
          'One Way Drop Taxi',
          'Airport Taxi Service',
          'Hourly Car Rental',
        ],
        contactPoint: {
          '@type': 'ContactPoint',
          telephone: telephone,
          contactType: 'customer service',
          areaServed: 'IN',
          availableLanguage: ['en', 'ta'],
        },
        ...(additionalSchema || {}),
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
};

export default TaxiSchema;
