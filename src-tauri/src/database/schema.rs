// @generated automatically by Diesel CLI.

diesel::table! {
    ai_processing_queue (id) {
        id -> Integer,
        photo_id -> Integer,
        processing_type -> Text,
        status -> Text,
        priority -> Integer,
        attempts -> Integer,
        error_message -> Nullable<Text>,
        created_at -> Timestamp,
        started_at -> Nullable<Timestamp>,
        completed_at -> Nullable<Timestamp>,
    }
}

diesel::table! {
    faces (id) {
        id -> Integer,
        photo_id -> Integer,
        bbox_x -> Float,
        bbox_y -> Float,
        bbox_width -> Float,
        bbox_height -> Float,
        embedding -> Nullable<Text>,
        created_at -> Timestamp,
        person_id -> Nullable<Integer>,
        model_version -> Nullable<Text>,
    }
}

diesel::table! {
    objects (id) {
        id -> Integer,
        photo_id -> Integer,
        label -> Text,
        confidence -> Float,
        bbox_x -> Float,
        bbox_y -> Float,
        bbox_width -> Float,
        bbox_height -> Float,
        created_at -> Timestamp,
        model_version -> Nullable<Text>,
    }
}

diesel::table! {
    people (id) {
        id -> Integer,
        name -> Nullable<Text>,
        representative_face_id -> Nullable<Integer>,
        created_at -> Timestamp,
        updated_at -> Timestamp,
    }
}

diesel::table! {
    photo_embeddings (id) {
        id -> Integer,
        photo_id -> Integer,
        embedding -> Text,
        model_name -> Text,
        created_at -> Timestamp,
        model_version -> Nullable<Text>,
    }
}

diesel::table! {
    photos (id) {
        id -> Integer,
        user_id -> Integer,
        filename -> Text,
        file_path -> Text,
        thumbnail_path -> Nullable<Text>,
        file_hash -> Text,
        file_size -> BigInt,
        mime_type -> Text,
        width -> Nullable<Integer>,
        height -> Nullable<Integer>,
        taken_at -> Nullable<Timestamp>,
        created_at -> Timestamp,
        updated_at -> Timestamp,
        camera_make -> Nullable<Text>,
        camera_model -> Nullable<Text>,
        lens_model -> Nullable<Text>,
        focal_length -> Nullable<Float>,
        aperture -> Nullable<Float>,
        shutter_speed -> Nullable<Text>,
        iso -> Nullable<Integer>,
        flash_used -> Nullable<Bool>,
        orientation -> Nullable<Integer>,
        gps_latitude -> Nullable<Float>,
        gps_longitude -> Nullable<Float>,
        gps_altitude -> Nullable<Float>,
        exposure_mode -> Nullable<Text>,
        white_balance -> Nullable<Text>,
        metering_mode -> Nullable<Text>,
        software -> Nullable<Text>,
        color_space -> Nullable<Text>,
        exposure_bias -> Nullable<Float>,
        max_aperture -> Nullable<Float>,
        subject_distance -> Nullable<Float>,
        scene_capture_type -> Nullable<Text>,
        gain_control -> Nullable<Text>,
        contrast -> Nullable<Text>,
        saturation -> Nullable<Text>,
        sharpness -> Nullable<Text>,
        digital_zoom_ratio -> Nullable<Float>,
        focal_length_35mm -> Nullable<Integer>,
    }
}

diesel::table! {
    smart_album_photos (id) {
        id -> Integer,
        smart_album_id -> Integer,
        photo_id -> Integer,
        added_at -> Timestamp,
    }
}

diesel::table! {
    smart_albums (id) {
        id -> Integer,
        user_id -> Integer,
        name -> Text,
        description -> Nullable<Text>,
        query_type -> Text,
        query_params -> Text,
        auto_update -> Bool,
        created_at -> Timestamp,
        updated_at -> Timestamp,
    }
}

diesel::table! {
    users (id) {
        id -> Integer,
        username -> Text,
        email -> Text,
        password_hash -> Text,
        created_at -> Timestamp,
        updated_at -> Timestamp,
        role -> Text,
    }
}

diesel::joinable!(ai_processing_queue -> photos (photo_id));
diesel::joinable!(faces -> photos (photo_id));
diesel::joinable!(objects -> photos (photo_id));
diesel::joinable!(photo_embeddings -> photos (photo_id));
diesel::joinable!(photos -> users (user_id));
diesel::joinable!(smart_album_photos -> photos (photo_id));
diesel::joinable!(smart_album_photos -> smart_albums (smart_album_id));
diesel::joinable!(smart_albums -> users (user_id));

diesel::allow_tables_to_appear_in_same_query!(
    ai_processing_queue,
    faces,
    objects,
    people,
    photo_embeddings,
    photos,
    smart_album_photos,
    smart_albums,
    users,
);