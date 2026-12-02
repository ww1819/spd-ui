<template>
  <el-dialog
    title="选择供应商"
    :visible.sync="thRefSupplierDialogVisible"
    append-to-body
    width="420px"
    :close-on-click-modal="false"
    @close="handleThRefSupplierDialogClose"
  >
    <p style="margin: 0 0 12px; color: #606266; font-size: 13px;">
      所选单据未带出供应商，请指定本次退货的供应商（确定后写入表头并带入明细；取消则不引用）。
    </p>
    <el-form label-width="80px" size="small">
      <el-form-item label="供应商" required>
        <SelectSupplier v-model="thRefSupplierTempId" :onlyEnabled="true" placeholder="请选择供应商" />
      </el-form-item>
    </el-form>
    <span slot="footer" class="dialog-footer">
      <el-button size="small" class="spd-btn spd-btn--secondary" @click="cancelThRefSupplierPick">取 消</el-button>
      <el-button type="primary" size="small" class="spd-btn spd-btn--primary" @click="confirmThRefSupplier">确 定</el-button>
    </span>
  </el-dialog>
</template>

<script>
import { createHostProxyMixin } from '@/mixins/hostProxyMixin'
import SelectSupplier from '@/components/SelectModel/SelectSupplier'

export default {
  name: 'RefundGoodsApplySupplierDialog',
  mixins: [createHostProxyMixin(vm => vm.$options && vm.$options.name === 'RefundGoodsApply' && vm.thRefSupplierDialogVisible !== undefined)],
  components: { SelectSupplier },
  inheritAttrs: false
}
</script>
