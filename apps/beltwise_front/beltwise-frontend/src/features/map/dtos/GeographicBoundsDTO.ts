/** Geographic bounding box returned by `GET /map/geographic/states/{stateId}`. */
export interface GeographicBoundsDTO {
  west: number;
  south: number;
  east: number;
  north: number;
}
