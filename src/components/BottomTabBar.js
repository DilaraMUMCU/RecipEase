import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

export default function BottomTabBar({ activeTab, onTabPress }) {
  const tabs = [
    { key: 'Home', label: 'Home', iconType: 'ion', activeIcon: 'home', inactiveIcon: 'home-outline' },
    { key: 'Chat', label: 'Chef AI', iconType: 'mci', activeIcon: 'chef-hat', inactiveIcon: 'chef-hat' },
    { key: 'Scan', label: 'AI Scan', iconType: 'ion', activeIcon: 'camera', inactiveIcon: 'camera-outline' },
    { key: 'Favorites', label: 'Favorites', iconType: 'ion', activeIcon: 'heart', inactiveIcon: 'heart-outline' },
    { key: 'Profile', label: 'Profile', iconType: 'ion', activeIcon: 'person', inactiveIcon: 'person-outline' },
  ];

  return (
    <View style={styles.container}>
      {tabs.map((tab) => {
        const isActive = activeTab === tab.key;
        const iconColor = isActive ? '#E76F51' : '#8E877E';

        return (
          <TouchableOpacity
            key={tab.key}
            style={styles.tabItem}
            onPress={() => onTabPress(tab.key)}
            activeOpacity={0.7}
          >
            <View style={styles.iconContainer}>
              {tab.iconType === 'mci' ? (
                <MaterialCommunityIcons
                  name={tab.activeIcon}
                  size={22}
                  color={iconColor}
                />
              ) : (
                <Ionicons
                  name={isActive ? tab.activeIcon : tab.inactiveIcon}
                  size={22}
                  color={iconColor}
                />
              )}
            </View>
            <Text style={[styles.tabLabel, isActive && styles.tabLabelActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#EFEAE2',
    paddingVertical: 8,
    paddingBottom: 14,
    justifyContent: 'space-around',
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: -3 },
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  iconContainer: {
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 3,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#8E877E',
  },
  tabLabelActive: {
    color: '#E76F51',
    fontWeight: '800',
  },
});
