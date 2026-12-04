import request from '@/utils/request'

/** 结构补全状态 */
export function getSqlInitStatus() {
  return request({
    url: '/monitor/sqlInit/status',
    method: 'get'
  })
}

/**
 * 手工执行结构补全（可能耗时数分钟）
 * @param {boolean} forceFull 是否全量
 */
export function runSqlInit(forceFull) {
  return request({
    url: '/monitor/sqlInit/run',
    method: 'post',
    data: { forceFull: !!forceFull },
    timeout: 600000
  })
}
