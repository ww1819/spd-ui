import request from '@/utils/request'

/** 科室年度领用 */
export function listDeptAnnualConsume(query) {
  return request({
    url: '/datacenter/deptAnnualConsume/list',
    method: 'get',
    params: query
  })
}
