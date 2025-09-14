// Debug script to test file upload MIME types
// Run this in browser console on the PhotosPage

// Function to create a test file with specific extension
function createTestFile(name, content = 'test', mimeType = 'image/jpeg') {
    const blob = new Blob([content], { type: mimeType });
    return new File([blob], name, { type: mimeType });
}

// Test different file extensions and MIME types
const testFiles = [
    createTestFile('test.jpg', 'fake-jpg-content', 'image/jpeg'),
    createTestFile('test.jpeg', 'fake-jpeg-content', 'image/jpeg'),
    createTestFile('test.jpg', 'fake-jpg-content', 'image/jpg'),
    createTestFile('test.jpeg', 'fake-jpeg-content', 'image/jpg')
];

console.log('Testing file MIME types:');
testFiles.forEach(file => {
    console.log(`File: ${file.name}, MIME: ${file.type}, Size: ${file.size}`);
});

// Function to test upload (call this manually)
function testUpload(fileIndex = 0) {
    if (window.store && window.store.dispatch) {
        const file = testFiles[fileIndex];
        console.log(`Uploading ${file.name} with MIME type ${file.type}`);
        
        // Import uploadPhoto action
        // window.store.dispatch(uploadPhoto(file));
        
        // Or test with FormData directly
        const formData = new FormData();
        formData.append('file', file);
        
        fetch('http://localhost:3000/api/photos/upload', {
            method: 'POST',
            body: formData,
            headers: {
                // Don't set Content-Type, let browser set it
            }
        })
        .then(response => response.json())
        .then(data => {
            console.log(`Upload result for ${file.name}:`, data);
        })
        .catch(error => {
            console.error(`Upload error for ${file.name}:`, error);
        });
    } else {
        console.error('Redux store not available');
    }
}

console.log('Run testUpload(0), testUpload(1), etc. to test different files');
console.log('Available test files:', testFiles.map((f, i) => `${i}: ${f.name} (${f.type})`));