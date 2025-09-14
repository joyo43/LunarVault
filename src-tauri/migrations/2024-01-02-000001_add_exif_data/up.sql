-- Add EXIF metadata columns to photos table
ALTER TABLE photos ADD COLUMN camera_make TEXT;
ALTER TABLE photos ADD COLUMN camera_model TEXT;
ALTER TABLE photos ADD COLUMN lens_model TEXT;
ALTER TABLE photos ADD COLUMN focal_length REAL;
ALTER TABLE photos ADD COLUMN aperture REAL;
ALTER TABLE photos ADD COLUMN shutter_speed TEXT;
ALTER TABLE photos ADD COLUMN iso INTEGER;
ALTER TABLE photos ADD COLUMN flash_used BOOLEAN;
ALTER TABLE photos ADD COLUMN orientation INTEGER;
ALTER TABLE photos ADD COLUMN gps_latitude REAL;
ALTER TABLE photos ADD COLUMN gps_longitude REAL;
ALTER TABLE photos ADD COLUMN gps_altitude REAL;
ALTER TABLE photos ADD COLUMN exposure_mode TEXT;
ALTER TABLE photos ADD COLUMN white_balance TEXT;
ALTER TABLE photos ADD COLUMN metering_mode TEXT;

-- Create indexes for commonly queried EXIF fields
CREATE INDEX idx_photos_camera_make ON photos (camera_make);
CREATE INDEX idx_photos_camera_model ON photos (camera_model);
CREATE INDEX idx_photos_iso ON photos (iso);
CREATE INDEX idx_photos_gps_latitude ON photos (gps_latitude);
CREATE INDEX idx_photos_gps_longitude ON photos (gps_longitude);
CREATE INDEX idx_photos_taken_at ON photos (taken_at);