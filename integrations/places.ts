export type PlaceReview = { author?: string; rating?: number; text?: string; time?: string };
export type PlaceListing = { id: string; name?: string; address?: string; website?: string; mapsUrl?: string; categories?: string[]; phone?: string; status?: string; rating?: number; ratingCount?: number; reviews?: PlaceReview[] };

export async function searchGooglePlaces(name: string, location: string, apiKey: string): Promise<PlaceListing[]> {
  const response = await fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.websiteUri,places.googleMapsUri,places.types,places.internationalPhoneNumber,places.businessStatus,places.rating,places.userRatingCount,places.reviews',
    },
    body: JSON.stringify({ textQuery: `${name}, ${location}`, pageSize: 5 }),
    signal: AbortSignal.timeout(8_000),
  });
  if (!response.ok) throw new Error(`Google Places devolvió HTTP ${response.status}`);
  const data = await response.json() as { places?: Array<Record<string, any>> };
  return (data.places || []).map((place) => ({
    id: String(place.id || ''), name: place.displayName?.text, address: place.formattedAddress,
    website: place.websiteUri, mapsUrl: place.googleMapsUri, categories: place.types,
    phone: place.internationalPhoneNumber, status: place.businessStatus,
    rating: place.rating, ratingCount: place.userRatingCount,
    reviews: (place.reviews || []).slice(0, 5).map((review: any) => ({ author: review.authorAttribution?.displayName, rating: review.rating, text: review.text?.text || review.originalText?.text, time: review.publishTime })),
  }));
}
