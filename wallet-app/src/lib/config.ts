import { Platform } from 'react-native';

const LOCAL_HOST = Platform.select({ android: '10.0.2.2', default: 'localhost' });

export const API_BASE_URL = `http://${LOCAL_HOST}:8080`;

export const MAX_AMOUNT_PAISE = 10_000_000;

export const PIN_LENGTH = 4;
