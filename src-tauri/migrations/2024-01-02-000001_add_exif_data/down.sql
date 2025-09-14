-- Drop indexes for EXIF fields
DROP INDEX IF EXISTS idx_photos_camera_make;
DROP INDEX IF EXISTS idx_photos_camera_model;
DROP INDEX IF EXISTS idx_photos_iso;
DROP INDEX IF EXISTS idx_photos_gps_latitude;
DROP INDEX IF EXISTS idx_photos_gps_longitude;
DROP INDEX IF EXISTS idx_photos_taken_at;

-- Remove EXIF metadata columns from photos table
ALTER TABLE photos DROP COLUMN camera_make;
ALTER TABLE photos DROP COLUMN camera_model;
ALTER TABLE photos DROP COLUMN lens_model;
ALTER TABLE photos DROP COLUMN focal_length;
ALTER TABLE photos DROP COLUMN aperture;
ALTER TABLE photos DROP COLUMN shutter_speed;
ALTER TABLE photos DROP COLUMN iso;
ALTER TABLE photos DROP COLUMN flash_used;
ALTER TABLE photos DROP COLUMN orientation;
ALTER TABLE photos DROP COLUMN gps_latitude;
ALTER TABLE photos DROP COLUMN gps_longitude;
ALTER TABLE photos DROP COLUMN gps_altitude;
ALTER TABLE photos DROP COLUMN exposure_mode;
ALTER TABLE photos DROP COLUMN white_balance;
ALTER TABLE photos DROP COLUMN metering_mode;