import { AvatarLogic } from '../../core/avatarLogic.js';

export const APPEARANCE_CATEGORIES = [
    { id: 'face', label: 'Face', icon: 'fa-user' },
    { id: 'hair', label: 'Hair', icon: 'fa-scissors' },
    { id: 'eyes', label: 'Eyes', icon: 'fa-eye' },
    { id: 'style', label: 'Style', icon: 'fa-glasses' }
];

export const APPEARANCE_SECTIONS = [
    {
        category: 'face',
        title: 'Face',
        fields: [
            { key: 'skinTone', label: 'Skin Tone', type: 'color', options: AvatarLogic.SKIN_TONES, hexMap: AvatarLogic.SKIN_TONE_HEX },
            { key: 'faceShape', label: 'Face Shape', type: 'style', options: AvatarLogic.FACE_SHAPES },
            { key: 'noseShape', label: 'Nose Shape', type: 'style', options: AvatarLogic.NOSE_SHAPES }
        ]
    },
    {
        category: 'hair',
        title: 'Hair',
        fields: [
            { key: 'hairStyle', label: 'Hairstyle', type: 'style', options: AvatarLogic.HAIR_STYLES },
            { key: 'hairColorBase', label: 'Hair Color', type: 'color', options: AvatarLogic.HAIR_COLORS, hexMap: AvatarLogic.HAIR_COLOR_HEX }
        ]
    },
    {
        category: 'eyes',
        title: 'Eyes',
        fields: [
            { key: 'eyeShape', label: 'Eye Shape', type: 'style', options: AvatarLogic.EYE_SHAPES },
            { key: 'eyeColor', label: 'Eye Color', type: 'color', options: AvatarLogic.EYE_COLORS, hexMap: AvatarLogic.EYE_COLOR_HEX },
            { key: 'eyebrowStyle', label: 'Eyebrows', type: 'style', options: AvatarLogic.EYEBROW_STYLES },
            { key: 'eyelashStyle', label: 'Eyelashes', type: 'style', options: AvatarLogic.EYELASH_STYLES, genderLimit: 'female' }
        ]
    },
    {
        category: 'style',
        title: 'Style & Details',
        fields: [
            { key: 'facialHairStyle', label: 'Facial Hair', type: 'style', options: AvatarLogic.FACIAL_HAIR_STYLES, genderLimit: 'male' },
            { key: 'facialHairColor', label: 'Beard Color', type: 'color', options: AvatarLogic.FACIAL_HAIR_COLORS, hexMap: AvatarLogic.HAIR_COLOR_HEX, genderLimit: 'male', dependsOn: 'facialHairStyle' },
            { key: 'glassesStyle', label: 'Glasses', type: 'style', options: AvatarLogic.GLASSES_STYLES },
            { key: 'glassesColor', label: 'Glasses Color', type: 'color', options: AvatarLogic.GLASSES_COLORS, hexMap: AvatarLogic.GLASSES_COLOR_HEX, dependsOn: 'glassesStyle' },
            { key: 'lipstickColor', label: 'Lipstick', type: 'color', options: AvatarLogic.LIPSTICK_COLORS, hexMap: AvatarLogic.LIPSTICK_COLOR_HEX, genderLimit: 'female' },
            { key: 'blushColor', label: 'Blush', type: 'color', options: AvatarLogic.BLUSH_COLORS, hexMap: AvatarLogic.BLUSH_COLOR_HEX, genderLimit: 'female' }
        ]
    }
];
