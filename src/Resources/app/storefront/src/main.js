const PluginManager = window.PluginManager;

PluginManager.register(
    'AccessibilityWidget',
    () => import('./accessibility-widget/accessibility-widget.plugin'),
    '[data-accessibility-widget]'
);
