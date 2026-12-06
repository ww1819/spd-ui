import request from '@/utils/request'

// 查询月结初始化列表
export function monthInitDataList(query) {
  return request({
    url: '/warehouse/yj/monthInitDataList',
    method: 'get',
    params: query
  })
}

/** 采购购入报表（按分类） */
export function purchaseInboundByCategory(query) {
  return request({
    url: '/warehouse/yj/purchaseInboundByCategory',
    method: 'get',
    params: query
  })
}

/** 采购购入报表（按供应商） */
export function purchaseInboundBySupplier(query) {
  return request({
    url: '/warehouse/yj/purchaseInboundBySupplier',
    method: 'get',
    params: query
  })
}

/** 科室领用报表（按科室+库房分类） */
export function deptConsumeByCategory(query) {
  return request({
    url: '/warehouse/yj/deptConsumeByCategory',
    method: 'get',
    params: query
  })
}

/** 科室领用汇总报表（按科室：领用/退库/净领用） */
export function deptConsumeSummary(query) {
  return request({
    url: '/warehouse/yj/deptConsumeSummary',
    method: 'get',
    params: query
  })
}

// 月结处理
export function monthHandleData(query) {
  return request({
    url: '/warehouse/yj/monthHandleData',
    method: 'get',
    params: query
  })
}


// 清除月结
export function monthClearData(query) {
  return request({
    url: '/warehouse/yj/monthClearData',
    method: 'get',
    params: query
  })
}


