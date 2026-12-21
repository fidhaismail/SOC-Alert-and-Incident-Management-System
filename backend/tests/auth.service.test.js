// Mock dependencies
jest.mock('../src/models/auth.model');
jest.mock('bcrypt');
jest.mock('jsonwebtoken');

const authModel = require('../src/models/auth.model');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const authService = require('../src/services/auth.service');

describe('Authentication Service', () => {

    beforeEach(() => {
        jest.clearAllMocks();
        process.env.JWT_SECRET = 'test-secret';
    });

    // TEST 1: Successful login
    test('should login successfully with valid credentials', async () => {

        authModel.getUserByUsername.mockResolvedValue({
            user_id: 1,
            user_name: 'fidha',
            password: 'hashed_password',
            role: 'admin'
        });

        bcrypt.compare.mockResolvedValue(true);

        jwt.sign.mockReturnValue('mock_jwt_token');

        const result = await authService.login(
            'fidha',
            'password123'
        );

        expect(result.token).toBe('mock_jwt_token');

        expect(authModel.getUserByUsername)
            .toHaveBeenCalledWith('fidha');

        expect(bcrypt.compare)
            .toHaveBeenCalledWith(
                'password123',
                'hashed_password'
            );

        expect(jwt.sign).toHaveBeenCalled();
    });


    // TEST 2: User does not exist
    test('should throw error if user does not exist', async () => {

        authModel.getUserByUsername.mockResolvedValue(null);

        await expect(
            authService.login('unknown', 'password123')
        ).rejects.toThrow('User not found');

        expect(bcrypt.compare).not.toHaveBeenCalled();
    });


    // TEST 3: Incorrect password
    test('should reject invalid password', async () => {

        authModel.getUserByUsername.mockResolvedValue({
            user_id: 1,
            user_name: 'fidha',
            password: 'hashed_password',
            role: 'admin'
        });

        bcrypt.compare.mockResolvedValue(false);

        await expect(
            authService.login('fidha', 'wrongpassword')
        ).rejects.toThrow('Invalid password');

        expect(jwt.sign).not.toHaveBeenCalled();
    });


    // TEST 4: JWT secret missing
    test('should throw error if JWT secret is missing', async () => {

        delete process.env.JWT_SECRET;

        authModel.getUserByUsername.mockResolvedValue({
            user_id: 1,
            user_name: 'fidha',
            password: 'hashed_password',
            role: 'admin'
        });

        bcrypt.compare.mockResolvedValue(true);

        await expect(
            authService.login('fidha', 'password123')
        ).rejects.toThrow('JWT secret is not configured');

        expect(jwt.sign).not.toHaveBeenCalled();
    });

});