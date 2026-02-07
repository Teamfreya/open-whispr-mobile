#!/usr/bin/env ruby
require 'xcodeproj'

project_path = 'ios/Aivo.xcodeproj'
project = Xcodeproj::Project.open(project_path)

puts "📱 Fixing Xcode project..."

# Get the main Aivo target
main_target = project.targets.find { |t| t.name == 'Aivo' }
unless main_target
  puts "❌ Could not find Aivo target"
  exit 1
end

puts "✅ Found Aivo target"

# Get or create the Aivo group
aivo_group = project.main_group.find_subpath('Aivo', true)

# Add native module files to the project
native_files = [
  'ios/Aivo/BackgroundAudioRecorder.swift',
  'ios/Aivo/BackgroundAudioRecorder.m',
  'ios/Aivo/SharedDefaultsModule.swift',
  'ios/Aivo/SharedDefaultsModule.m'
]

native_files.each do |file_path|
  file_name = File.basename(file_path)

  # Check if file already exists in project
  existing = aivo_group.files.find { |f| f.path == file_name }
  if existing
    puts "⏭️  #{file_name} already in project"
    next
  end

  # Add file reference
  file_ref = aivo_group.new_file(file_path.sub('ios/Aivo/', ''))

  # Add to target's compile sources
  main_target.source_build_phase.add_file_reference(file_ref)
  puts "✅ Added #{file_name}"
end

# Update entitlements in build settings
main_target.build_configurations.each do |config|
  config.build_settings['CODE_SIGN_ENTITLEMENTS'] = 'Aivo/Aivo.entitlements'
end
puts "✅ Set entitlements path"

# Create keyboard extension target
keyboard_target = project.targets.find { |t| t.name == 'AivoKeyboard' }

unless keyboard_target
  puts "📦 Creating AivoKeyboard extension target..."

  # Create the target
  keyboard_target = project.new_target(:app_extension, 'AivoKeyboard', :ios, '15.1')

  # Create group for keyboard files
  keyboard_group = project.main_group.find_subpath('AivoKeyboard', true) || project.main_group.new_group('AivoKeyboard', 'AivoKeyboard')

  # Add keyboard files
  keyboard_files = [
    { path: 'KeyboardViewController.swift', name: 'KeyboardViewController.swift' },
    { path: 'Info.plist', name: 'Info.plist' },
    { path: 'AivoKeyboard.entitlements', name: 'AivoKeyboard.entitlements' }
  ]

  keyboard_files.each do |file_info|
    full_path = "ios/AivoKeyboard/#{file_info[:path]}"
    next unless File.exist?(full_path)

    file_ref = keyboard_group.new_file(file_info[:path])

    # Add Swift files to compile sources
    if file_info[:path].end_with?('.swift')
      keyboard_target.source_build_phase.add_file_reference(file_ref)
    end

    puts "✅ Added #{file_info[:name]} to AivoKeyboard"
  end

  # Configure build settings for keyboard extension
  keyboard_target.build_configurations.each do |config|
    config.build_settings['PRODUCT_BUNDLE_IDENTIFIER'] = 'com.caroloom.aivo.keyboard'
    config.build_settings['INFOPLIST_FILE'] = 'AivoKeyboard/Info.plist'
    config.build_settings['CODE_SIGN_ENTITLEMENTS'] = 'AivoKeyboard/AivoKeyboard.entitlements'
    config.build_settings['SWIFT_VERSION'] = '5.0'
    config.build_settings['TARGETED_DEVICE_FAMILY'] = '1,2'
    config.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = '15.1'
    config.build_settings['SKIP_INSTALL'] = 'YES'
    config.build_settings['PRODUCT_NAME'] = '$(TARGET_NAME)'
    config.build_settings['SWIFT_EMIT_LOC_STRINGS'] = 'YES'
    config.build_settings['GENERATE_INFOPLIST_FILE'] = 'NO'
    config.build_settings['CURRENT_PROJECT_VERSION'] = '1'
    config.build_settings['MARKETING_VERSION'] = '1.0'
  end

  # Add keyboard extension as dependency of main app
  main_target.add_dependency(keyboard_target)

  # Add keyboard to embed extensions build phase
  embed_phase = main_target.build_phases.find { |p| p.is_a?(Xcodeproj::Project::Object::PBXCopyFilesBuildPhase) && p.name == 'Embed App Extensions' }

  unless embed_phase
    embed_phase = project.new(Xcodeproj::Project::Object::PBXCopyFilesBuildPhase)
    embed_phase.name = 'Embed App Extensions'
    embed_phase.dst_subfolder_spec = '13' # PlugIns folder
    main_target.build_phases << embed_phase
  end

  # Add keyboard product to embed phase
  keyboard_product = keyboard_target.product_reference
  if keyboard_product
    build_file = embed_phase.add_file_reference(keyboard_product)
    build_file.settings = { 'ATTRIBUTES' => ['RemoveHeadersOnCopy'] }
  end

  puts "✅ Created AivoKeyboard target"
else
  puts "⏭️  AivoKeyboard target already exists"
end

# Set main app bundle identifier
main_target.build_configurations.each do |config|
  config.build_settings['PRODUCT_BUNDLE_IDENTIFIER'] = 'com.caroloom.aivo'
end
puts "✅ Set bundle identifiers"

# Save the project
project.save
puts "✅ Project saved!"
puts ""
puts "🎉 Done! Now open Xcode, select your team for signing, and build."
