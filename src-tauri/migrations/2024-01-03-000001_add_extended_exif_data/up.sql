-- Add extended EXIF metadata columns to photos table
ALTER TABLE photos ADD COLUMN software TEXT;
ALTER TABLE photos ADD COLUMN color_space TEXT;
ALTER TABLE photos ADD COLUMN exposure_bias REAL;
ALTER TABLE photos ADD COLUMN max_aperture REAL;
ALTER TABLE photos ADD COLUMN subject_distance REAL;
ALTER TABLE photos ADD COLUMN scene_capture_type TEXT;
ALTER TABLE photos ADD COLUMN gain_control TEXT;
ALTER TABLE photos ADD COLUMN contrast TEXT;
ALTER TABLE photos ADD COLUMN saturation TEXT;
ALTER TABLE photos ADD COLUMN sharpness TEXT;
ALTER TABLE photos ADD COLUMN digital_zoom_ratio REAL;
ALTER TABLE photos ADD COLUMN focal_length_35mm INTEGER;

-- Create indexes for commonly queried extended EXIF fields
CREATE INDEX idx_photos_software ON photos (software);
CREATE INDEX idx_photos_color_space ON photos (color_space);
CREATE INDEX idx_photos_focal_length_35mm ON photos (focal_length_35mm);