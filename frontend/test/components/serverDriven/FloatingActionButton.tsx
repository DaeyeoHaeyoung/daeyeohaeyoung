import React from 'react';
import { TouchableOpacity, StyleSheet } from 'react-native';
import { Plus, Edit, Camera, MessageCircle } from 'lucide-react-native';
import Colors from '@/constants/Theme';

interface FloatingActionButtonProps {
  icon?: 'plus' | 'edit' | 'camera' | 'message';
  size?: 'small' | 'medium' | 'large';
  position?: 'bottom-right' | 'bottom-left' | 'bottom-center';
  onPress?: () => void;
}

export default function FloatingActionButton({
  icon = 'plus',
  size = 'large',
  position = 'bottom-right',
  onPress,
}: FloatingActionButtonProps) {
  const getIconComponent = () => {
    const iconSize = size === 'small' ? 20 : size === 'medium' ? 24 : 28;
    const iconColor = '#FFFFFF';

    switch (icon) {
      case 'plus':
        return <Plus size={iconSize} color={iconColor} />;
      case 'edit':
        return <Edit size={iconSize} color={iconColor} />;
      case 'camera':
        return <Camera size={iconSize} color={iconColor} />;
      case 'message':
        return <MessageCircle size={iconSize} color={iconColor} />;
      default:
        return <Plus size={iconSize} color={iconColor} />;
    }
  };

  const getButtonSize = () => {
    switch (size) {
      case 'small':
        return 48;
      case 'medium':
        return 56;
      case 'large':
        return 64;
      default:
        return 64;
    }
  };

  const getPositionStyle = () => {
    const buttonSize = getButtonSize();
    const bottom = 20;
    const horizontal = 20;

    switch (position) {
      case 'bottom-right':
        return { bottom, right: horizontal };
      case 'bottom-left':
        return { bottom, left: horizontal };
      case 'bottom-center':
        return { bottom, alignSelf: 'center' as const };
      default:
        return { bottom, right: horizontal };
    }
  };

  const buttonSize = getButtonSize();

  return (
    <TouchableOpacity
      style={[
        styles.fab,
        {
          width: buttonSize,
          height: buttonSize,
          borderRadius: buttonSize / 2,
        },
        getPositionStyle(),
      ]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      {getIconComponent()}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
});
