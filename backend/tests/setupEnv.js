process.env.NODE_ENV = 'test';
process.env.DB_NAME = process.env.TEST_DB_NAME || 'soc_test_db';
process.env.JWT_SECRET = 'jest-test-jwt-secret';
process.env.GEMINI_API_KEY = 'jest-test-gemini-key';
process.env.GEMINI_MODEL = 'test-gemini-model';
