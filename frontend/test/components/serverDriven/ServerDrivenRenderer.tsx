import React from 'react';
import { View } from 'react-native';
import ProfileSection from '@/components/ProfileSection';
import AccountHighlight from '@/components/AccountHighlight';
import ImagePicker from '@/components/ImagePicker';
import StatsGrid from './StatsGrid';
import MenuList from './MenuList';
import FormSection from './FormSection';
import LocationPicker from './LocationPicker';
import SubmitButton from './SubmitButton';
import ChatRoomList from './ChatRoomList';
import LocationHeader from './LocationHeader';
import KeyGenerationStatus from './KeyGenerationStatus';
import RentalItemsGrid from './RentalItemsGrid';
import FloatingActionButton from './FloatingActionButton';
import Header from '@/components/Header';
import { NotificationSettings } from '@/components/NotificationSettings';
import { useUser } from '@/stores/userStore';
import { useFormContext } from './FormContext';
import { useRouter } from 'expo-router';
import {
  ComponentConfig,
  ProfileHeaderProps,
  AccountHighlightProps,
  StatsGridProps,
  MenuListProps,
  FormSectionProps,
  LocationPickerProps,
  SubmitButtonProps,
} from './types';

interface ServerDrivenRendererProps {
  components: ComponentConfig[];
  actionHandlers?: {
    onRoomPress?: (roomData: any) => void;
    onDeletePress?: (roomId: string) => void;
    onLocationUpdate?: (locationText: string, locationObj?: any) => void;
    onStatusUpdate?: (hasKeys: boolean) => void;
    onItemPress?: (item: any) => void;
    onRefresh?: () => void;
    onLoadMore?: (lastItemId: number) => void;
    setRefreshTrigger?: (trigger: () => void) => void;
    onPress?: () => void;
    getUserLocation?: () => any;
  };
}

export default function ServerDrivenRenderer({
  components,
  actionHandlers = {},
}: ServerDrivenRendererProps) {
  const { currentUser } = useUser();

  // FormContext가 있는지 확인 (선택적으로 사용)
  let formContext;
  try {
    formContext = useFormContext();
  } catch {
    // FormContext가 없는 경우 무시
    formContext = null;
  }

  const renderComponent = (component: ComponentConfig) => {
    const { id, type, props } = component;

    switch (type) {
      case 'Header':
        return <Header key={id} {...props} />;

      case 'ProfileHeader':
        return (
          <ProfileSection
            key={id}
            user={currentUser}
            {...(props as ProfileHeaderProps)}
          />
        );

      case 'AccountHighlight':
        return (
          <AccountHighlight
            key={id}
            accountNumber={currentUser.accountNumber || ''}
            balance="1,234,500원"
            showBalance={props.showBalance || false}
            {...(props as AccountHighlightProps)}
          />
        );

      case 'StatsGrid':
        return <StatsGrid key={id} {...(props as StatsGridProps)} />;

      case 'MenuList':
        return <MenuList key={id} {...(props as MenuListProps)} />;

      case 'ImagePicker':
        if (!formContext) {
          console.warn('ImagePicker requires FormContext');
          return null;
        }
        return (
          <View key={id} style={{ padding: 16 }}>
            <ImagePicker
              images={formContext.formData.images || []}
              onImagesChange={(images) =>
                formContext.updateField('images', images)
              }
              maxImages={props.maxImages || 5}
              title={props.title || '이미지'}
            />
          </View>
        );

      case 'FormSection':
        return <FormSection key={id} {...(props as FormSectionProps)} />;

      case 'LocationPicker':
        return <LocationPicker key={id} {...(props as LocationPickerProps)} />;

      case 'SubmitButton':
        // SubmitButton은 더 이상 사용하지 않음 (헤더 버튼으로 대체)
        console.warn(
          'SubmitButton is deprecated. Use headerButton in config instead.'
        );
        return null;

      case 'ChatRoomList':
        return (
          <ChatRoomList
            key={id}
            {...props}
            onRoomPress={actionHandlers.onRoomPress}
            onDeletePress={actionHandlers.onDeletePress}
          />
        );

      case 'LocationHeader':
        return (
          <LocationHeader
            key={id}
            {...props}
            isExternalLoading={
              actionHandlers.getLocationLoadingState
                ? actionHandlers.getLocationLoadingState()
                : false
            }
            onLocationUpdate={actionHandlers.onLocationUpdate}
          />
        );

      case 'KeyGenerationStatus':
        return (
          <KeyGenerationStatus
            key={id}
            {...props}
            onStatusUpdate={actionHandlers.onStatusUpdate}
          />
        );

      case 'RentalItemsGrid':
        return (
          <RentalItemsGrid
            key={id}
            {...props}
            onItemPress={actionHandlers.onItemPress}
            onRefresh={actionHandlers.onRefresh}
            onLoadMore={actionHandlers.onLoadMore}
            onSetRefreshTrigger={actionHandlers.setRefreshTrigger}
            userLocation={
              actionHandlers.getUserLocation
                ? actionHandlers.getUserLocation()
                : null
            }
          />
        );

      case 'FloatingActionButton':
        return (
          <FloatingActionButton
            key={id}
            {...props}
            onPress={actionHandlers.onPress}
          />
        );

      case 'NotificationSettings':
        return <NotificationSettings key={id} {...props} />;

      default:
        console.warn(`Unknown component type: ${type}`);
        return null;
    }
  };

  return <View>{components.map(renderComponent)}</View>;
}
