import React, { useState } from 'react';
import { Radio, message, Button, Space } from 'antd';
import { apiUrl } from '../../config/index';

interface VersionControlProps {
  onSuccess?: () => void;
}

const VersionControl: React.FC<VersionControlProps> = ({ onSuccess }) => {
  // 版本列表
  const versions = ['最新', 'v1'];

  // 状态管理
  const [selectedVersion, setSelectedVersion] = useState('最新');
  const [versionTarget, setVersionTarget] = useState('1'); // '全部：1' 或 '白名单：2'
  const [loading, setLoading] = useState(false);

  // 设置应用版本
  const handleSetAppVersion = async () => {
    setLoading(true);
    try {
      // 将'最新'映射为'latest'传给后端
      const versionParam =
        selectedVersion === '最新' ? 'latest' : selectedVersion;

      const response = await fetch(apiUrl + '/setAPPVersion', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          version: versionParam,
          target: versionTarget,
        }),
      });

      const data = await response.json();
      if (data.result === 100) {
        message.success('版本设置成功');
        if (onSuccess) {
          onSuccess();
        }
      } else {
        message.error(data.error || '版本设置失败');
      }
    } catch (error) {
      message.error('网络请求失败');
    } finally {
      setLoading(false);
    }
  };

  // 版本单选组变化处理
  const handleVersionChange = (e) => {
    setSelectedVersion(e.target.value);
  };

  // 目标单选组变化处理
  const handleTargetChange = (e) => {
    setVersionTarget(e.target.value);
  };

  return (
    <div style={{ padding: 20, backgroundColor: '#fafafa', borderRadius: 8 }}>
      <h3 style={{ marginBottom: 20 }}>版本控制</h3>

      <div style={{ marginBottom: 20 }}>
        <div style={{ marginBottom: 8, fontWeight: 'bold' }}>选择版本：</div>
        <Radio.Group
          onChange={handleVersionChange}
          value={selectedVersion}
          style={{ width: '100%' }}
        >
          <Space direction="vertical" style={{ width: '100%' }}>
            {versions.map((version) => (
              <Radio key={version} value={version} style={{ width: '100%' }}>
                {version}
              </Radio>
            ))}
          </Space>
        </Radio.Group>
      </div>

      <div style={{ marginBottom: 20 }}>
        <div style={{ marginBottom: 8, fontWeight: 'bold' }}>生效范围：</div>
        <Radio.Group
          onChange={handleTargetChange}
          value={versionTarget}
          style={{ width: '100%' }}
        >
          <Space direction="vertical" style={{ width: '100%' }}>
            <Radio value="1" style={{ width: '100%' }}>
              全部生效
            </Radio>
            <Radio value="2" style={{ width: '100%' }}>
              仅直连白名单用户生效
            </Radio>
          </Space>
        </Radio.Group>
      </div>

      <Button
        type="primary"
        onClick={handleSetAppVersion}
        loading={loading}
        style={{ marginTop: 10 }}
      >
        确认设置
      </Button>

      <div
        style={{
          marginTop: 20,
          padding: 10,
          backgroundColor: '#e6f7ff',
          borderRadius: 4,
          fontSize: 12,
        }}
      >
        <p>说明：</p>
        <ul style={{ margin: 0, paddingLeft: 20 }}>
          <li>选择'最新'版本将应用系统最新的功能和修复</li>
          <li>选择'v1'版本将应用指定的稳定版本</li>
          <li>'全部生效'表示所有用户都会应用所选版本</li>
          <li>'仅直连白名单用户生效'表示只有白名单中的用户会应用所选版本</li>
        </ul>
      </div>
    </div>
  );
};

export default VersionControl;
